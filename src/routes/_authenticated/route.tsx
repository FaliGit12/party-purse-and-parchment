import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Outlet, createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { KeyRound, LogOut, ShieldAlert } from "lucide-react";
import type { ReactElement, SyntheticEvent } from "react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { AppSidebar } from "@/components/app-sidebar";
import { CampaignContext } from "@/components/campaign-context";
import { CampaignCrest } from "@/components/coin-display";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { supabase } from "@/integrations/supabase/client";
import { campaignAccessQueryOptions, useCampaignRealtime } from "@/lib/campaign-queries";

const PENDING_INVITE_STORAGE_KEY = "dnd_pending_invite_code";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ location }) => {
    const { data, error } = await supabase.auth.getUser();
    if (error !== null || data.user === null) {
      throw redirect({
        to: "/auth",
        search: { next: location.href },
      });
    }
  },
  component: AuthenticatedLayout,
});

function InviteGate({ userEmail }: { userEmail: string }): ReactElement {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [code, setCode] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const stored = window.sessionStorage.getItem(PENDING_INVITE_STORAGE_KEY);
    if (stored !== null && stored.trim() !== "") {
      setCode(stored);
    }
  }, []);

  async function handleAccept(event: SyntheticEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const clean = code.trim().toUpperCase();
    if (clean === "") {
      toast.error("Introduce el código de invitación que te dio el Dungeon Master.");
      return;
    }
    setSubmitting(true);
    const { error } = await supabase.rpc("accept_campaign_invitation", { _code: clean });
    setSubmitting(false);
    if (error !== null) {
      toast.error(error.message);
      return;
    }
    window.sessionStorage.removeItem(PENDING_INVITE_STORAGE_KEY);
    toast.success("¡Bienvenido a Caminantes del horizonte!");
    await queryClient.invalidateQueries({ queryKey: ["campaign-access"] });
  }

  async function handleSignOut(): Promise<void> {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="flex min-h-screen items-center justify-center fantasy-backdrop px-4 py-10">
      <div className="tome-panel w-full max-w-md rounded-xl p-6 sm:p-8">
        <div className="text-center">
          <CampaignCrest className="mx-auto h-12 w-12 text-primary" />
          <h1 className="mt-4 font-display text-2xl font-bold text-foreground">
            Acceso por invitación
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Esta crónica es privada. Introduce el código entregado por el Dungeon Master para unirte
            con <span className="text-foreground">{userEmail}</span>.
          </p>
        </div>

        <form
          onSubmit={(event) => {
            void handleAccept(event);
          }}
          className="mt-6 space-y-4"
        >
          <div className="space-y-1.5">
            <Label htmlFor="invite-code">Código de invitación</Label>
            <Input
              id="invite-code"
              value={code}
              onChange={(event) => {
                setCode(event.target.value.toUpperCase());
              }}
              placeholder="HORIZONTE-XXXXXX"
              className="font-mono uppercase tracking-wider"
              required
            />
          </div>
          <Button variant="gold" type="submit" disabled={submitting} className="w-full">
            <KeyRound className="h-4 w-4" />
            {submitting ? "Verificando sello..." : "Unirme a la campaña"}
          </Button>
        </form>

        <div className="my-6 gold-rule" />

        <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <ShieldAlert className="h-3.5 w-3.5 text-primary" />
            Solo miembros autorizados
          </span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              void handleSignOut();
            }}
          >
            <LogOut className="h-3.5 w-3.5" />
            Cerrar sesión
          </Button>
        </div>
      </div>
    </div>
  );
}

function AuthenticatedLayout(): ReactElement {
  const accessQuery = useQuery(campaignAccessQueryOptions);
  const campaignId = accessQuery.data?.campaign?.id ?? null;
  useCampaignRealtime(campaignId);

  if (accessQuery.isPending) {
    return (
      <div className="flex min-h-screen items-center justify-center fantasy-backdrop">
        <div className="flex flex-col items-center gap-3 text-center">
          <CampaignCrest className="h-10 w-10 animate-pulse text-primary" />
          <p className="font-display text-sm tracking-wider text-muted-foreground">
            Abriendo la crónica...
          </p>
        </div>
      </div>
    );
  }

  if (accessQuery.data === null || accessQuery.data === undefined) {
    return (
      <div className="flex min-h-screen items-center justify-center fantasy-backdrop px-4">
        <p className="text-sm text-muted-foreground">Verificando sesión...</p>
      </div>
    );
  }

  const access = accessQuery.data;
  if (access.campaign === null) {
    return <InviteGate userEmail={access.email} />;
  }

  const activeContext = {
    campaign: access.campaign,
    userId: access.userId,
    email: access.email,
    isAdmin: access.isAdmin,
  };

  return (
    <CampaignContext.Provider value={activeContext}>
      <SidebarProvider>
        <div className="flex min-h-screen w-full fantasy-backdrop">
          <AppSidebar
            campaignName={access.campaign.name}
            userEmail={access.email}
            isAdmin={access.isAdmin}
          />
          <div className="flex min-w-0 flex-1 flex-col">
            <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b border-border/80 bg-sidebar/90 px-4 backdrop-blur-xs">
              <div className="flex min-w-0 items-center gap-2.5">
                <SidebarTrigger />
                <span className="truncate font-display text-sm font-semibold text-foreground sm:text-base">
                  {access.campaign.name}
                </span>
              </div>
              <Badge variant={access.isAdmin ? "gold" : "secondary"}>
                {access.isAdmin ? "Dungeon Master" : "Jugador"}
              </Badge>
            </header>
            <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
              <Outlet />
            </main>
          </div>
        </div>
      </SidebarProvider>
    </CampaignContext.Provider>
  );
}