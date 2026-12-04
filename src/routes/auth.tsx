import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, KeyRound, Mail, ShieldCheck } from "lucide-react";
import type { ReactElement, SyntheticEvent } from "react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { CampaignCrest } from "@/components/coin-display";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { lovable } from "@/integrations/lovable/index";
import { supabase } from "@/integrations/supabase/client";

const PENDING_INVITE_STORAGE_KEY = "dnd_pending_invite_code";
const PENDING_NEXT_STORAGE_KEY = "dnd_pending_next_path";

const authSearchSchema = z.object({
  next: z.string().optional(),
  code: z.string().optional(),
});

function sanitizeNextPath(raw: string | undefined): string {
  if (raw === undefined || !raw.startsWith("/") || raw.startsWith("//")) {
    return "/panel";
  }
  return raw;
}

export const Route = createFileRoute("/auth")({
  validateSearch: (search) => {
    const parsed = authSearchSchema.safeParse(search);
    if (!parsed.success) {
      return {};
    }
    return parsed.data;
  },
  head: () => ({
    meta: [
      { title: "Acceso — Caminantes del horizonte" },
      {
        name: "description",
        content: "Inicia sesión o regístrate para acceder a la campaña privada Caminantes del horizonte.",
      },
      { property: "og:title", content: "Acceso — Caminantes del horizonte" },
      {
        property: "og:description",
        content: "Puerta privada de acceso para los miembros de la campaña.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});

function GoogleGIcon(): ReactElement {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      className="h-[18px] w-[18px] shrink-0"
      aria-hidden="true"
    >
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

function AuthPage(): ReactElement {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const nextTarget = sanitizeNextPath(search.next);

  const [mode, setMode] = useState<"login" | "signup" | "forgot">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [emailSentMessage, setEmailSentMessage] = useState<string | null>(null);

  useEffect(() => {
    if (search.code !== undefined && search.code.trim() !== "") {
      window.sessionStorage.setItem(PENDING_INVITE_STORAGE_KEY, search.code.trim().toUpperCase());
    }
    if (search.next !== undefined && search.next.startsWith("/")) {
      window.sessionStorage.setItem(PENDING_NEXT_STORAGE_KEY, sanitizeNextPath(search.next));
    }
  }, [search.code, search.next]);

  useEffect(() => {
    let active = true;
    async function checkExistingSession(): Promise<void> {
      const { data } = await supabase.auth.getUser();
      if (!active || data.user === null) {
        return;
      }
      const storedNext = window.sessionStorage.getItem(PENDING_NEXT_STORAGE_KEY);
      window.sessionStorage.removeItem(PENDING_NEXT_STORAGE_KEY);
      const destination = sanitizeNextPath(storedNext ?? nextTarget);
      await navigate({ to: destination, replace: true });
    }
    void checkExistingSession();
    return () => {
      active = false;
    };
  }, [navigate, nextTarget]);

  async function handleLogin(event: SyntheticEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const cleanEmail = email.trim();
    if (cleanEmail === "" || password === "") {
      toast.error("Introduce tu correo y contraseña.");
      return;
    }
    setSubmitting(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });
    setSubmitting(false);
    if (error !== null) {
      toast.error(error.message);
      return;
    }
    window.sessionStorage.removeItem(PENDING_NEXT_STORAGE_KEY);
    await navigate({ to: nextTarget, replace: true });
  }

  async function handleSignUp(event: SyntheticEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const cleanEmail = email.trim();
    if (cleanEmail === "" || password.length < 6) {
      toast.error("Introduce un correo válido y una contraseña de al menos 6 caracteres.");
      return;
    }
    setSubmitting(true);
    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}${nextTarget}`,
      },
    });
    setSubmitting(false);
    if (error !== null) {
      toast.error(error.message);
      return;
    }
    if (data.session === null) {
      setEmailSentMessage(
        "Hemos enviado un enlace de confirmación a tu correo. Confirma tu cuenta para entrar en la campaña.",
      );
      toast.success("Revisa tu correo para confirmar el registro.");
      return;
    }
    await navigate({ to: nextTarget, replace: true });
  }

  async function handleResetRequest(event: SyntheticEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const cleanEmail = email.trim();
    if (cleanEmail === "") {
      toast.error("Escribe tu correo electrónico para recibir el enlace.");
      return;
    }
    setSubmitting(true);
    const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setSubmitting(false);
    if (error !== null) {
      toast.error(error.message);
      return;
    }
    setEmailSentMessage(
      "Si existe una cuenta asociada a ese correo, recibirás un enlace para restablecer tu contraseña.",
    );
    toast.success("Enlace de recuperación enviado.");
  }

  async function handleOAuth(provider: "google" | "lovable"): Promise<void> {
    window.sessionStorage.setItem(PENDING_NEXT_STORAGE_KEY, nextTarget);
    setSubmitting(true);
    const result = await lovable.auth.signInWithOAuth(provider, {
      redirect_uri: window.location.origin,
    });
    if (result.error !== null && result.error !== undefined) {
      setSubmitting(false);
      toast.error(result.error.message);
      return;
    }
    if (result.redirected === true) {
      return;
    }
    setSubmitting(false);
    await navigate({ to: nextTarget, replace: true });
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center fantasy-backdrop px-4 py-10">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-primary"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Volver a la portada
          </Link>
          <div className="mt-4 flex justify-center">
            <CampaignCrest className="h-12 w-12 text-primary" />
          </div>
          <h1 className="mt-3 font-display text-2xl font-bold text-foreground">
            Caminantes del horizonte
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Acceso privado para los aventureros y el Dungeon Master
          </p>
        </div>

        {search.code !== undefined && search.code !== "" && (
          <div className="flex items-center gap-2.5 rounded-lg border border-primary/50 bg-primary/10 px-4 py-3 text-sm text-foreground">
            <KeyRound className="h-4 w-4 shrink-0 text-primary" />
            <span>
              Invitación detectada: <strong className="font-mono">{search.code.toUpperCase()}</strong>
            </span>
          </div>
        )}

        <div className="tome-panel rounded-xl p-6">
          {emailSentMessage === null ? (
            <>
              <Tabs
                value={mode}
                onValueChange={(value) => {
                  if (value === "login" || value === "signup" || value === "forgot") {
                    setMode(value);
                  }
                }}
              >
                <TabsList className="grid w-full grid-cols-2 bg-muted/80">
                  <TabsTrigger value="login">Iniciar sesión</TabsTrigger>
                  <TabsTrigger value="signup">Crear cuenta</TabsTrigger>
                </TabsList>

                <TabsContent value="login" className="mt-5">
                  <form
                    onSubmit={(event) => {
                      void handleLogin(event);
                    }}
                    className="space-y-4"
                  >
                    <div className="space-y-1.5">
                      <Label htmlFor="login-email">Correo electrónico</Label>
                      <Input
                        id="login-email"
                        type="email"
                        autoComplete="email"
                        required
                        value={email}
                        onChange={(event) => {
                          setEmail(event.target.value);
                        }}
                        placeholder="aventurero@correo.com"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="login-password">Contraseña</Label>
                        <button
                          type="button"
                          onClick={() => {
                            setMode("forgot");
                          }}
                          className="text-xs text-primary hover:underline"
                        >
                          ¿Olvidaste tu contraseña?
                        </button>
                      </div>
                      <Input
                        id="login-password"
                        type="password"
                        autoComplete="current-password"
                        required
                        value={password}
                        onChange={(event) => {
                          setPassword(event.target.value);
                        }}
                        placeholder="••••••••"
                      />
                    </div>
                    <Button variant="gold" type="submit" disabled={submitting} className="w-full">
                      {submitting ? "Abriendo puertas..." : "Entrar en la crónica"}
                    </Button>
                  </form>
                </TabsContent>

                <TabsContent value="signup" className="mt-5">
                  <form
                    onSubmit={(event) => {
                      void handleSignUp(event);
                    }}
                    className="space-y-4"
                  >
                    <div className="space-y-1.5">
                      <Label htmlFor="signup-email">Correo electrónico</Label>
                      <Input
                        id="signup-email"
                        type="email"
                        autoComplete="email"
                        required
                        value={email}
                        onChange={(event) => {
                          setEmail(event.target.value);
                        }}
                        placeholder="aventurero@correo.com"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="signup-password">Contraseña</Label>
                      <Input
                        id="signup-password"
                        type="password"
                        autoComplete="new-password"
                        required
                        minLength={6}
                        value={password}
                        onChange={(event) => {
                          setPassword(event.target.value);
                        }}
                        placeholder="Mínimo 6 caracteres"
                      />
                    </div>
                    <Button variant="gold" type="submit" disabled={submitting} className="w-full">
                      {submitting ? "Creando cuenta..." : "Crear cuenta"}
                    </Button>
                  </form>
                </TabsContent>

                <TabsContent value="forgot" className="mt-5">
                  <form
                    onSubmit={(event) => {
                      void handleResetRequest(event);
                    }}
                    className="space-y-4"
                  >
                    <p className="text-sm text-muted-foreground">
                      Te enviaremos un enlace seguro a tu correo para elegir una nueva contraseña.
                    </p>
                    <div className="space-y-1.5">
                      <Label htmlFor="forgot-email">Correo electrónico</Label>
                      <Input
                        id="forgot-email"
                        type="email"
                        autoComplete="email"
                        required
                        value={email}
                        onChange={(event) => {
                          setEmail(event.target.value);
                        }}
                        placeholder="aventurero@correo.com"
                      />
                    </div>
                    <Button variant="gold" type="submit" disabled={submitting} className="w-full">
                      {submitting ? "Enviando..." : "Enviar enlace de recuperación"}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      className="w-full"
                      onClick={() => {
                        setMode("login");
                      }}
                    >
                      Volver a iniciar sesión
                    </Button>
                  </form>
                </TabsContent>
              </Tabs>

              {mode !== "forgot" && (
                <div className="mt-6 space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="flex-1 gold-rule" />
                    <span className="text-xs uppercase tracking-wider text-muted-foreground">
                      o continúa con
                    </span>
                    <div className="flex-1 gold-rule" />
                  </div>

                  <Button
                    type="button"
                    variant="googleDark"
                    size="lg"
                    disabled={submitting}
                    onClick={() => {
                      void handleOAuth("google");
                    }}
                    className="w-full"
                  >
                    <GoogleGIcon />
                    <span>Continuar con Google</span>
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    size="lg"
                    disabled={submitting}
                    onClick={() => {
                      void handleOAuth("lovable");
                    }}
                    className="w-full gap-2.5"
                  >
                    <LovableMark className="h-[18px] w-[18px]" />
                    <span>Continuar con Lovable</span>
                  </Button>
                </div>
              )}
            </>
          ) : (
            <div className="space-y-4 text-center">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-primary/40 bg-primary/15 text-primary">
                <Mail className="h-5 w-5" />
              </div>
              <p className="text-sm leading-relaxed text-foreground">{emailSentMessage}</p>
              <Button
                variant="outline"
                className="w-full"
                onClick={() => {
                  setEmailSentMessage(null);
                  setMode("login");
                }}
              >
                Volver a iniciar sesión
              </Button>
            </div>
          )}
        </div>

        <p className="flex items-center justify-center gap-1.5 text-center text-xs text-muted-foreground">
          <ShieldCheck className="h-3.5 w-3.5 text-primary" />
          Tras iniciar sesión necesitarás un código de invitación si es tu primera vez.
        </p>
      </div>
    </div>
  );
}