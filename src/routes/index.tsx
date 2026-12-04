import { useQueryClient } from "@tanstack/react-query";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { Backpack, BookOpen, Coins, KeyRound, LogOut, Shield, Users } from "lucide-react";
import type { ReactElement } from "react";
import { useEffect, useState } from "react";

import { CampaignCrest } from "@/components/coin-display";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Caminantes del horizonte — Crónica privada de D&D" },
      {
        name: "description",
        content:
          "Acceso privado para el grupo de campaña Caminantes del horizonte: personajes, inventario, tesoro compartido y diario de sesiones.",
      },
      { property: "og:title", content: "Caminantes del horizonte" },
      {
        property: "og:description",
        content:
          "Acceso privado para nuestra campaña de Dungeons & Dragons: personajes, inventario, economía y diario.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const CHRONICLE_SECTIONS: ReadonlyArray<{
  title: string;
  detail: string;
  icon: typeof Users;
}> = [
  {
    title: "Personajes del grupo",
    detail: "Fichas de cada aventurero, nivel, raza, clase y bolsa personal.",
    icon: Users,
  },
  {
    title: "Inventario compartido",
    detail: "Armas, pociones y reliquias con transferencias directas entre compañeros.",
    icon: Backpack,
  },
  {
    title: "Tesoro y economía",
    detail: "Oro, plata y cobre sincronizados automáticamente en cada compra o botín.",
    icon: Coins,
  },
  {
    title: "Diario de campaña",
    detail: "Crónicas de cada sesión, misiones activas, PNJ y lugares memorables.",
    icon: BookOpen,
  },
];

function Index(): ReactElement {
  const [signedInEmail, setSignedInEmail] = useState<string | null>(null);
  const [checkedSession, setCheckedSession] = useState(false);
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  useEffect(() => {
    let mounted = true;
    async function loadUser(): Promise<void> {
      const { data } = await supabase.auth.getUser();
      if (!mounted) {
        return;
      }
      const email = data.user?.email ?? null;
      setSignedInEmail(email);
      setCheckedSession(true);
    }
    void loadUser();
    return () => {
      mounted = false;
    };
  }, []);

  async function handleSignOut(): Promise<void> {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    setSignedInEmail(null);
    await navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="flex min-h-screen flex-col fantasy-backdrop text-foreground">
      <header className="border-b border-border/70 bg-sidebar/80 backdrop-blur-xs">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <CampaignCrest className="h-7 w-7 text-primary" />
            <span className="font-display text-sm font-semibold tracking-wider text-foreground sm:text-base">
              Caminantes del horizonte
            </span>
          </div>
          <div className="flex items-center gap-2">
            {checkedSession && signedInEmail !== null ? (
              <>
                <span className="hidden text-xs text-muted-foreground sm:inline">
                  {signedInEmail}
                </span>
                <Button variant="gold" size="sm" asChild>
                  <Link to="/panel">Abrir crónica</Link>
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    void handleSignOut();
                  }}
                >
                  <LogOut className="h-4 w-4" />
                  <span className="sr-only sm:not-sr-only">Salir</span>
                </Button>
              </>
            ) : (
              <Button variant="gold" size="sm" asChild>
                <Link to="/auth">Iniciar sesión</Link>
              </Button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-4 py-12 sm:px-6 sm:py-16">
        <section className="parchment-band relative overflow-hidden rounded-xl px-6 py-12 text-center sm:px-12 sm:py-16">
          <p className="font-display text-xs uppercase tracking-[0.28em] text-primary">
            Mesa privada de Dungeons &amp; Dragons
          </p>
          <div className="mx-auto my-5 flex justify-center">
            <CampaignCrest className="h-14 w-14 text-primary" />
          </div>
          <h1 className="mx-auto max-w-3xl font-display text-4xl font-bold tracking-wide text-foreground sm:text-6xl">
            Caminantes del horizonte
          </h1>
          <p className="mx-auto mt-5 max-w-2xl font-lore text-lg leading-relaxed text-muted-foreground sm:text-xl">
            El grimorio compartido de nuestra aventura: fichas de personajes, tesoro del grupo,
            inventario sincronizado y crónicas de cada sesión bajo llave para los invitados.
          </p>

          <div className="mx-auto my-8 max-w-xs gold-rule" />

          <div className="flex flex-wrap items-center justify-center gap-3">
            {checkedSession && signedInEmail !== null ? (
              <Button variant="gold" size="lg" asChild>
                <Link to="/panel">Entrar al panel de campaña</Link>
              </Button>
            ) : (
              <>
                <Button variant="gold" size="lg" asChild>
                  <Link to="/auth">Entrar a la campaña</Link>
                </Button>
                <Button variant="outline" size="lg" asChild>
                  <Link to="/auth" search={{ next: "/panel" }}>
                    <KeyRound className="h-4 w-4 text-primary" />
                    Tengo un código de invitación
                  </Link>
                </Button>
              </>
            )}
          </div>
        </section>

        <section className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CHRONICLE_SECTIONS.map((section) => {
            const Icon = section.icon;
            return (
              <div key={section.title} className="tome-panel rounded-lg p-5">
                <Icon className="h-5 w-5 text-primary" />
                <h2 className="mt-3 font-display text-base font-semibold text-foreground">
                  {section.title}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                  {section.detail}
                </p>
              </div>
            );
          })}
        </section>

        <p className="mt-10 flex items-center justify-center gap-2 text-center text-xs text-muted-foreground">
          <Shield className="h-3.5 w-3.5 text-primary" />
          Acceso privado exclusivo por invitación del Dungeon Master.
        </p>
      </main>
    </div>
  );
}
