import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Ban, Copy, Crown, KeyRound, Plus, Shield, Trash2, Users } from "lucide-react";
import type { ReactElement, SyntheticEvent } from "react";
import { useState } from "react";
import { toast } from "sonner";

import { useCampaignContext } from "@/components/campaign-context";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import type { CampaignInvitationRecord, CampaignMemberRecord } from "@/lib/campaign-queries";
import {
  campaignInvitationsQueryOptions,
  campaignMembersQueryOptions,
  logCampaignActivity,
} from "@/lib/campaign-queries";
import { formatShortDate, generateInviteCode } from "@/lib/dnd";

async function handleCopyInviteLink(invitation: CampaignInvitationRecord): Promise<void> {
  const url = `${window.location.origin}/auth?code=${encodeURIComponent(invitation.code)}`;
  try {
    await navigator.clipboard.writeText(url);
    toast.success("Enlace de invitación copiado al portapapeles.");
  } catch {
    toast.info(`Código: ${invitation.code}`);
  }
}

export const Route = createFileRoute("/_authenticated/campana")({
  head: () => ({
    meta: [
      { title: "Acceso y campaña — Caminantes del horizonte" },
      {
        name: "description",
        content: "Miembros de la campaña, invitaciones privadas y ajustes del Dungeon Master.",
      },
      { property: "og:title", content: "Acceso y campaña — Caminantes del horizonte" },
      {
        property: "og:description",
        content: "Miembros de la campaña, invitaciones privadas y ajustes del Dungeon Master.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CampaignAdminPage,
});

function CampaignAdminPage(): ReactElement {
  const { campaign, userId, email, isAdmin } = useCampaignContext();
  const queryClient = useQueryClient();

  const membersQuery = useQuery(campaignMembersQueryOptions(campaign.id));
  const invitationsQuery = useQuery({
    ...campaignInvitationsQueryOptions(campaign.id),
    enabled: isAdmin,
  });

  const members = membersQuery.data ?? [];
  const invitations = invitationsQuery.data ?? [];

  const [campName, setCampName] = useState(campaign.name);
  const [campDesc, setCampDesc] = useState(campaign.description);
  const [savingCampaign, setSavingCampaign] = useState(false);

  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<"user" | "admin">("user");
  const [creatingInvite, setCreatingInvite] = useState(false);

  async function handleSaveCampaign(event: SyntheticEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const cleanName = campName.trim();
    if (cleanName === "") {
      toast.error("El nombre de la campaña no puede quedar vacío.");
      return;
    }
    setSavingCampaign(true);
    const { error } = await supabase
      .from("campaigns")
      .update({ name: cleanName, description: campDesc.trim() })
      .eq("id", campaign.id);
    setSavingCampaign(false);
    if (error !== null) {
      toast.error(error.message);
      return;
    }
    await logCampaignActivity({
      campaignId: campaign.id,
      actorId: userId,
      actorLabel: email,
      actionType: "campana",
      summary: `Actualizó los datos de la campaña «${cleanName}».`,
    });
    toast.success("Datos de la campaña actualizados.");
    await queryClient.invalidateQueries({ queryKey: ["campaign-access"] });
  }

  async function handleCreateInvite(event: SyntheticEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const code = generateInviteCode();
    const cleanEmail = inviteEmail.trim().toLowerCase();
    setCreatingInvite(true);
    const { error } = await supabase.from("campaign_invitations").insert({
      campaign_id: campaign.id,
      code,
      invited_email: cleanEmail === "" ? null : cleanEmail,
      role: inviteRole,
      created_by: userId,
    });
    setCreatingInvite(false);
    if (error !== null) {
      toast.error(error.message);
      return;
    }
    setInviteEmail("");
    setInviteRole("user");
    toast.success(`Invitación ${code} generada.`);
    await queryClient.invalidateQueries({ queryKey: ["campaign", campaign.id, "invitations"] });
  }

  async function handleRevokeInvite(invitation: CampaignInvitationRecord): Promise<void> {
    const { error } = await supabase
      .from("campaign_invitations")
      .update({ revoked: true })
      .eq("id", invitation.id);
    if (error !== null) {
      toast.error(error.message);
      return;
    }
    toast.success(`Invitación ${invitation.code} revocada.`);
    await queryClient.invalidateQueries({ queryKey: ["campaign", campaign.id, "invitations"] });
  }

  async function handleRemoveMember(member: CampaignMemberRecord): Promise<void> {
    if (member.user_id === userId) {
      toast.error("No puedes expulsarte a ti mismo.");
      return;
    }
    const { error } = await supabase.from("campaign_members").delete().eq("id", member.id);
    if (error !== null) {
      toast.error(error.message);
      return;
    }
    toast.success("Miembro retirado de la campaña.");
    await queryClient.invalidateQueries({ queryKey: ["campaign", campaign.id, "members"] });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-foreground">Acceso y campaña</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Miembros con acceso a la crónica privada y controles de administración del Dungeon Master.
        </p>
      </div>

      <section className="tome-panel rounded-xl p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-foreground">
            <Users className="h-4 w-4 text-primary" />
            Miembros del grupo ({members.length})
          </h2>
          <Badge variant={isAdmin ? "gold" : "secondary"} className="gap-1">
            {isAdmin && <Crown className="h-3 w-3" />}
            Tu rol: {isAdmin ? "Dungeon Master" : "Jugador"}
          </Badge>
        </div>
        <div className="my-3 gold-rule" />

        {members.length === 0 ? (
          <p className="text-sm text-muted-foreground">Aún no hay miembros listados.</p>
        ) : (
          <ul className="space-y-2">
            {members.map((member) => (
              <li
                key={member.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/60 bg-background/40 px-4 py-2.5 text-sm"
              >
                <div>
                  <p className="font-medium text-foreground">
                    {member.member_email === "" ? "Aventurero" : member.member_email}
                    {member.user_id === userId && (
                      <span className="ml-2 text-xs text-primary">(tú)</span>
                    )}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    En la campaña desde {formatShortDate(member.joined_at)}
                  </p>
                </div>
                {isAdmin && member.user_id !== userId && (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => {
                      void handleRemoveMember(member);
                    }}
                    aria-label="Retirar miembro"
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {isAdmin ? (
        <>
          <form
            onSubmit={(event) => {
              void handleSaveCampaign(event);
            }}
            className="tome-panel space-y-4 rounded-xl p-5"
          >
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-foreground">
              <Crown className="h-4 w-4 text-gold-coin" />
              Editar datos de la campaña (Dungeon Master)
            </h2>
            <div className="space-y-1.5">
              <Label htmlFor="camp-name">Nombre de la campaña</Label>
              <Input
                id="camp-name"
                required
                value={campName}
                onChange={(event) => {
                  setCampName(event.target.value);
                }}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="camp-desc">Descripción</Label>
              <Textarea
                id="camp-desc"
                rows={3}
                value={campDesc}
                onChange={(event) => {
                  setCampDesc(event.target.value);
                }}
              />
            </div>
            <div className="flex justify-end">
              <Button variant="gold" type="submit" disabled={savingCampaign}>
                {savingCampaign ? "Guardando..." : "Guardar cambios"}
              </Button>
            </div>
          </form>

          <section className="tome-panel space-y-5 rounded-xl p-5">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-foreground">
              <KeyRound className="h-4 w-4 text-primary" />
              Invitaciones privadas
            </h2>

            <form
              onSubmit={(event) => {
                void handleCreateInvite(event);
              }}
              className="grid gap-3 sm:grid-cols-4 sm:items-end"
            >
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="inv-email">Correo del invitado (opcional)</Label>
                <Input
                  id="inv-email"
                  type="email"
                  value={inviteEmail}
                  onChange={(event) => {
                    setInviteEmail(event.target.value);
                  }}
                  placeholder="Déjalo vacío para código de un solo uso libre"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="inv-role">Permiso</Label>
                <Select
                  value={inviteRole}
                  onValueChange={(value) => {
                    if (value === "user" || value === "admin") {
                      setInviteRole(value);
                    }
                  }}
                >
                  <SelectTrigger id="inv-role">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="user">Jugador</SelectItem>
                    <SelectItem value="admin">Dungeon Master</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button variant="gold" type="submit" disabled={creatingInvite}>
                <Plus className="h-4 w-4" />
                {creatingInvite ? "Creando..." : "Crear invitación"}
              </Button>
            </form>

            <div className="gold-rule" />

            {invitations.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Aún no has creado códigos de invitación. Genera uno y comparte el enlace con tus
                amigos.
              </p>
            ) : (
              <ul className="space-y-2.5">
                {invitations.map((invitation) => {
                  const used = invitation.used_at !== null;
                  const active = !used && !invitation.revoked;
                  return (
                    <li
                      key={invitation.id}
                      className="flex flex-col gap-2 rounded-lg border border-border/60 bg-background/40 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <code className="rounded bg-muted px-2 py-0.5 font-mono text-sm font-semibold text-primary">
                            {invitation.code}
                          </code>
                          <Badge variant={invitation.role === "admin" ? "gold" : "secondary"}>
                            {invitation.role === "admin" ? "Dungeon Master" : "Jugador"}
                          </Badge>
                          <Badge
                            variant={used ? "questDone" : invitation.revoked ? "crimson" : "outline"}
                          >
                            {used ? "Usada" : invitation.revoked ? "Revocada" : "Disponible"}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {invitation.invited_email !== null && invitation.invited_email !== ""
                            ? `Reservada para ${invitation.invited_email}`
                            : "Válida para cualquier cuenta (un solo uso)"}{" "}
                          · Creada {formatShortDate(invitation.created_at)}
                        </p>
                      </div>
                      {active && (
                        <div className="flex items-center gap-1.5">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              void handleCopyInviteLink(invitation);
                            }}
                          >
                            <Copy className="h-3.5 w-3.5" />
                            Copiar enlace
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => {
                              void handleRevokeInvite(invitation);
                            }}
                            aria-label={`Revocar ${invitation.code}`}
                          >
                            <Ban className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </>
      ) : (
        <div className="tome-panel flex items-center gap-3 rounded-xl p-5 text-sm text-muted-foreground">
          <Shield className="h-5 w-5 shrink-0 text-primary" />
          Solo el Dungeon Master puede editar los detalles de la campaña y generar o revocar
          invitaciones privadas.
        </div>
      )}
    </div>
  );
}