import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { KeyRound } from "lucide-react";
import type { ReactElement, SyntheticEvent } from "react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { CampaignCrest } from "@/components/coin-display";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Restablecer contraseña — Caminantes del horizonte" },
      { name: "description", content: "Establece una nueva contraseña para tu cuenta de campaña." },
      { property: "og:title", content: "Restablecer contraseña — Caminantes del horizonte" },
      {
        property: "og:description",
        content: "Establece una nueva contraseña para tu cuenta de campaña.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage(): ReactElement {
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/u, ""));
    if (hashParams.get("type") === "recovery") {
      setReady(true);
    }
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        setReady(true);
      }
    });
    return () => {
      data.subscription.unsubscribe();
    };
  }, []);

  async function handleSubmit(event: SyntheticEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (password.length < 6) {
      toast.error("La contraseña debe tener al menos 6 caracteres.");
      return;
    }
    if (password !== confirmPassword) {
      toast.error("Las contraseñas no coinciden.");
      return;
    }
    setSaving(true);
    const { error } = await supabase.auth.updateUser({ password });
    setSaving(false);
    if (error !== null) {
      toast.error(error.message);
      return;
    }
    toast.success("Contraseña actualizada correctamente.");
    await navigate({ to: "/panel", replace: true });
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center fantasy-backdrop px-4 py-10">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <div className="flex justify-center">
            <CampaignCrest className="h-11 w-11 text-primary" />
          </div>
          <h1 className="mt-3 font-display text-2xl font-bold text-foreground">
            Nueva contraseña
          </h1>
        </div>

        <div className="tome-panel rounded-xl p-6">
          {ready ? (
            <form
              onSubmit={(event) => {
                void handleSubmit(event);
              }}
              className="space-y-4"
            >
              <div className="space-y-1.5">
                <Label htmlFor="new-password">Nueva contraseña</Label>
                <Input
                  id="new-password"
                  type="password"
                  minLength={6}
                  required
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                  }}
                  placeholder="Mínimo 6 caracteres"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="confirm-password">Repetir contraseña</Label>
                <Input
                  id="confirm-password"
                  type="password"
                  minLength={6}
                  required
                  value={confirmPassword}
                  onChange={(event) => {
                    setConfirmPassword(event.target.value);
                  }}
                  placeholder="Confirma tu contraseña"
                />
              </div>
              <Button variant="gold" type="submit" disabled={saving} className="w-full">
                {saving ? "Guardando..." : "Guardar nueva contraseña"}
              </Button>
            </form>
          ) : (
            <div className="space-y-4 text-center">
              <KeyRound className="mx-auto h-8 w-8 text-primary" />
              <p className="text-sm text-muted-foreground">
                Abre esta página desde el enlace de recuperación que recibiste en tu correo.
              </p>
              <Button variant="outline" asChild className="w-full">
                <Link to="/auth">Volver al acceso</Link>
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}