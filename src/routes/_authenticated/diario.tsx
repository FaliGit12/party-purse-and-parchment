import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import {
  BookOpen,
  CheckCircle2,
  Circle,
  MapPin,
  Plus,
  ScrollText,
  Trash2,
  UserRound,
} from "lucide-react";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import type { LoreRecord, QuestRecord, SessionRecord } from "@/lib/campaign-queries";
import {
  campaignLoreQueryOptions,
  campaignQuestsQueryOptions,
  campaignSessionsQueryOptions,
  logCampaignActivity,
} from "@/lib/campaign-queries";
import type { LoreKind } from "@/lib/dnd";
import { formatShortDate, parseNonNegativeInt } from "@/lib/dnd";

export const Route = createFileRoute("/_authenticated/diario")({
  head: () => ({
    meta: [
      { title: "Diario de campaña — Caminantes del horizonte" },
      {
        name: "description",
        content: "Crónica de sesiones, misiones activas y completadas, PNJ y lugares importantes.",
      },
      { property: "og:title", content: "Diario de campaña — Caminantes del horizonte" },
      {
        property: "og:description",
        content: "Crónica de sesiones, misiones, PNJ y lugares de la campaña.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: JournalPage,
});

function JournalPage(): ReactElement {
  const { campaign, userId, email, isAdmin } = useCampaignContext();
  const queryClient = useQueryClient();

  const sessionsQuery = useQuery(campaignSessionsQueryOptions(campaign.id));
  const questsQuery = useQuery(campaignQuestsQueryOptions(campaign.id));
  const loreQuery = useQuery(campaignLoreQueryOptions(campaign.id));

  const sessions = sessionsQuery.data ?? [];
  const quests = questsQuery.data ?? [];
  const loreEntries = loreQuery.data ?? [];

  const nextSessionNum =
    sessions.length > 0 ? Math.max(...sessions.map((entry) => entry.session_number)) + 1 : 1;

  const [sessionNumber, setSessionNumber] = useState(String(nextSessionNum));
  const [sessionTitle, setSessionTitle] = useState("");
  const [sessionDate, setSessionDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [sessionSummary, setSessionSummary] = useState("");
  const [savingSession, setSavingSession] = useState(false);

  const [questTitle, setQuestTitle] = useState("");
  const [questDescription, setQuestDescription] = useState("");
  const [questReward, setQuestReward] = useState("");
  const [questFilter, setQuestFilter] = useState<"todas" | "activa" | "completada">("todas");
  const [savingQuest, setSavingQuest] = useState(false);

  const [loreType, setLoreType] = useState<LoreKind>("npc");
  const [loreName, setLoreName] = useState("");
  const [loreSubtitle, setLoreSubtitle] = useState("");
  const [loreDescription, setLoreDescription] = useState("");
  const [loreFilter, setLoreFilter] = useState<"todos" | LoreKind>("todos");
  const [savingLore, setSavingLore] = useState(false);

  async function handleCreateSession(event: SyntheticEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const cleanTitle = sessionTitle.trim();
    const num = parseNonNegativeInt(sessionNumber);
    if (cleanTitle === "" || num < 1) {
      toast.error("Indica un número de sesión válido y un título.");
      return;
    }
    setSavingSession(true);
    const { error } = await supabase.from("campaign_sessions").insert({
      campaign_id: campaign.id,
      session_number: num,
      title: cleanTitle,
      session_date: sessionDate,
      summary: sessionSummary.trim(),
      created_by: userId,
    });
    setSavingSession(false);
    if (error !== null) {
      toast.error(error.message);
      return;
    }
    await logCampaignActivity({
      campaignId: campaign.id,
      actorId: userId,
      actorLabel: email,
      actionType: "diario",
      summary: `Registró la Sesión #${num}: ${cleanTitle}.`,
    });
    setSessionTitle("");
    setSessionSummary("");
    setSessionNumber(String(num + 1));
    toast.success(`Sesión #${num} guardada en el diario.`);
    await queryClient.invalidateQueries({ queryKey: ["campaign", campaign.id] });
  }

  async function handleDeleteSession(entry: SessionRecord): Promise<void> {
    const { error } = await supabase.from("campaign_sessions").delete().eq("id", entry.id);
    if (error !== null) {
      toast.error(error.message);
      return;
    }
    toast.success(`Sesión #${entry.session_number} eliminada.`);
    await queryClient.invalidateQueries({ queryKey: ["campaign", campaign.id] });
  }

  async function handleCreateQuest(event: SyntheticEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const cleanTitle = questTitle.trim();
    if (cleanTitle === "") {
      toast.error("Escribe el título de la misión.");
      return;
    }
    setSavingQuest(true);
    const { error } = await supabase.from("campaign_quests").insert({
      campaign_id: campaign.id,
      title: cleanTitle,
      description: questDescription.trim(),
      reward: questReward.trim(),
      status: "activa",
      created_by: userId,
    });
    setSavingQuest(false);
    if (error !== null) {
      toast.error(error.message);
      return;
    }
    await logCampaignActivity({
      campaignId: campaign.id,
      actorId: userId,
      actorLabel: email,
      actionType: "diario",
      summary: `Añadió la misión «${cleanTitle}».`,
    });
    setQuestTitle("");
    setQuestDescription("");
    setQuestReward("");
    toast.success("Misión añadida.");
    await queryClient.invalidateQueries({ queryKey: ["campaign", campaign.id] });
  }

  async function handleToggleQuest(quest: QuestRecord): Promise<void> {
    const nextStatus = quest.status === "activa" ? "completada" : "activa";
    const { error } = await supabase
      .from("campaign_quests")
      .update({ status: nextStatus })
      .eq("id", quest.id);
    if (error !== null) {
      toast.error(error.message);
      return;
    }
    await logCampaignActivity({
      campaignId: campaign.id,
      actorId: userId,
      actorLabel: email,
      actionType: "diario",
      summary:
        nextStatus === "completada"
          ? `Completó la misión «${quest.title}».`
          : `Reabrió la misión «${quest.title}».`,
    });
    await queryClient.invalidateQueries({ queryKey: ["campaign", campaign.id] });
  }

  async function handleDeleteQuest(quest: QuestRecord): Promise<void> {
    const { error } = await supabase.from("campaign_quests").delete().eq("id", quest.id);
    if (error !== null) {
      toast.error(error.message);
      return;
    }
    toast.success("Misión eliminada.");
    await queryClient.invalidateQueries({ queryKey: ["campaign", campaign.id] });
  }

  async function handleCreateLore(event: SyntheticEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const cleanName = loreName.trim();
    if (cleanName === "") {
      toast.error("Indica el nombre del PNJ o lugar.");
      return;
    }
    setSavingLore(true);
    const { error } = await supabase.from("campaign_lore").insert({
      campaign_id: campaign.id,
      entry_type: loreType,
      name: cleanName,
      subtitle: loreSubtitle.trim(),
      description: loreDescription.trim(),
      created_by: userId,
    });
    setSavingLore(false);
    if (error !== null) {
      toast.error(error.message);
      return;
    }
    await logCampaignActivity({
      campaignId: campaign.id,
      actorId: userId,
      actorLabel: email,
      actionType: "diario",
      summary: `Anotó ${loreType === "npc" ? "al PNJ" : "el lugar"} «${cleanName}».`,
    });
    setLoreName("");
    setLoreSubtitle("");
    setLoreDescription("");
    toast.success("Entrada guardada en el diario.");
    await queryClient.invalidateQueries({ queryKey: ["campaign", campaign.id] });
  }

  async function handleDeleteLore(entry: LoreRecord): Promise<void> {
    const { error } = await supabase.from("campaign_lore").delete().eq("id", entry.id);
    if (error !== null) {
      toast.error(error.message);
      return;
    }
    toast.success(`${entry.name} eliminado.`);
    await queryClient.invalidateQueries({ queryKey: ["campaign", campaign.id] });
  }

  const visibleQuests = quests.filter(
    (quest) => questFilter === "todas" || quest.status === questFilter,
  );
  const visibleLore = loreEntries.filter(
    (entry) => loreFilter === "todos" || entry.entry_type === loreFilter,
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-foreground">Diario de campaña</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Registra cada sesión, sigue las misiones en curso y guarda PNJ y lugares importantes.
        </p>
      </div>

      <Tabs defaultValue="sesiones" className="space-y-5">
        <TabsList className="grid w-full max-w-md grid-cols-3 bg-card border border-border">
          <TabsTrigger value="sesiones">Sesiones ({sessions.length})</TabsTrigger>
          <TabsTrigger value="misiones">Misiones ({quests.length})</TabsTrigger>
          <TabsTrigger value="mundo">PNJ y lugares ({loreEntries.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="sesiones" className="space-y-6">
          <form
            onSubmit={(event) => {
              void handleCreateSession(event);
            }}
            className="tome-panel space-y-4 rounded-xl p-5"
          >
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-foreground">
              <BookOpen className="h-4 w-4 text-primary" />
              Registrar nueva sesión
            </h2>
            <div className="grid gap-3 sm:grid-cols-4">
              <div className="space-y-1.5">
                <Label htmlFor="sess-num">Sesión #</Label>
                <Input
                  id="sess-num"
                  type="number"
                  min={1}
                  required
                  value={sessionNumber}
                  onChange={(event) => {
                    setSessionNumber(event.target.value);
                  }}
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="sess-title">Título</Label>
                <Input
                  id="sess-title"
                  required
                  value={sessionTitle}
                  onChange={(event) => {
                    setSessionTitle(event.target.value);
                  }}
                  placeholder="Ej. Sombras sobre el paso helado"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="sess-date">Fecha</Label>
                <Input
                  id="sess-date"
                  type="date"
                  required
                  value={sessionDate}
                  onChange={(event) => {
                    setSessionDate(event.target.value);
                  }}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sess-summary">Resumen de la sesión</Label>
              <Textarea
                id="sess-summary"
                rows={3}
                value={sessionSummary}
                onChange={(event) => {
                  setSessionSummary(event.target.value);
                }}
                placeholder="Qué ocurrió, decisiones importantes, pistas halladas..."
              />
            </div>
            <div className="flex justify-end">
              <Button variant="gold" type="submit" disabled={savingSession}>
                <Plus className="h-4 w-4" />
                {savingSession ? "Guardando..." : "Guardar sesión"}
              </Button>
            </div>
          </form>

          {sessions.length === 0 ? (
            <p className="tome-panel rounded-xl p-8 text-center text-sm text-muted-foreground">
              Todavía no se ha escrito ninguna crónica de sesión.
            </p>
          ) : (
            <div className="space-y-4">
              {sessions.map((entry) => {
                const canDelete = isAdmin || entry.created_by === userId;
                return (
                  <article key={entry.id} className="tome-panel rounded-xl p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="gold">Sesión #{entry.session_number}</Badge>
                          <span className="text-xs text-muted-foreground">
                            {formatShortDate(entry.session_date)}
                          </span>
                        </div>
                        <h3 className="mt-2 font-display text-xl font-semibold text-foreground">
                          {entry.title}
                        </h3>
                      </div>
                      {canDelete && (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            void handleDeleteSession(entry);
                          }}
                          aria-label={`Eliminar sesión ${entry.session_number}`}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      )}
                    </div>
                    {entry.summary !== "" && (
                      <p className="mt-3 whitespace-pre-line font-lore text-base leading-relaxed text-muted-foreground">
                        {entry.summary}
                      </p>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </TabsContent>

        <TabsContent value="misiones" className="space-y-6">
          <form
            onSubmit={(event) => {
              void handleCreateQuest(event);
            }}
            className="tome-panel space-y-4 rounded-xl p-5"
          >
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-foreground">
              <ScrollText className="h-4 w-4 text-primary" />
              Nueva misión
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="quest-title">Título de la misión</Label>
                <Input
                  id="quest-title"
                  required
                  value={questTitle}
                  onChange={(event) => {
                    setQuestTitle(event.target.value);
                  }}
                  placeholder="Ej. Recuperar el astrolabio de plata"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="quest-reward">Recompensa o notas</Label>
                <Input
                  id="quest-reward"
                  value={questReward}
                  onChange={(event) => {
                    setQuestReward(event.target.value);
                  }}
                  placeholder="Ej. 250 PO y salvoconducto del gremio"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="quest-desc">Detalles</Label>
              <Textarea
                id="quest-desc"
                rows={2}
                value={questDescription}
                onChange={(event) => {
                  setQuestDescription(event.target.value);
                }}
                placeholder="Objetivos, encargante o pistas..."
              />
            </div>
            <div className="flex justify-end">
              <Button variant="gold" type="submit" disabled={savingQuest}>
                <Plus className="h-4 w-4" />
                {savingQuest ? "Añadiendo..." : "Añadir misión"}
              </Button>
            </div>
          </form>

          <div className="flex flex-wrap gap-2">
            {(["todas", "activa", "completada"] as const).map((status) => (
              <Button
                key={status}
                size="sm"
                variant={questFilter === status ? "gold" : "outline"}
                onClick={() => {
                  setQuestFilter(status);
                }}
              >
                {status === "todas" ? "Todas" : status === "activa" ? "Activas" : "Completadas"}
              </Button>
            ))}
          </div>

          {visibleQuests.length === 0 ? (
            <p className="tome-panel rounded-xl p-8 text-center text-sm text-muted-foreground">
              No hay misiones en este filtro.
            </p>
          ) : (
            <div className="space-y-3">
              {visibleQuests.map((quest) => {
                const completed = quest.status === "completada";
                const canDelete = isAdmin || quest.created_by === userId;
                return (
                  <article
                    key={quest.id}
                    className="tome-panel flex flex-col gap-3 rounded-xl p-4 sm:flex-row sm:items-start sm:justify-between"
                  >
                    <div className="flex items-start gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          void handleToggleQuest(quest);
                        }}
                        className="mt-0.5 text-primary hover:opacity-80"
                        aria-label={
                          completed
                            ? `Marcar ${quest.title} como activa`
                            : `Marcar ${quest.title} como completada`
                        }
                      >
                        {completed ? (
                          <CheckCircle2 className="h-5 w-5 text-emerald-quest" />
                        ) : (
                          <Circle className="h-5 w-5" />
                        )}
                      </button>
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3
                            className={
                              completed
                                ? "font-display text-base font-semibold text-muted-foreground line-through"
                                : "font-display text-base font-semibold text-foreground"
                            }
                          >
                            {quest.title}
                          </h3>
                          <Badge variant={completed ? "questDone" : "questActive"}>
                            {completed ? "Completada" : "Activa"}
                          </Badge>
                        </div>
                        {quest.description !== "" && (
                          <p className="font-lore text-sm text-muted-foreground">
                            {quest.description}
                          </p>
                        )}
                        {quest.reward !== "" && (
                          <p className="text-xs text-gold-coin">Recompensa: {quest.reward}</p>
                        )}
                      </div>
                    </div>
                    {canDelete && (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                          void handleDeleteQuest(quest);
                        }}
                        aria-label={`Eliminar misión ${quest.title}`}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </TabsContent>

        <TabsContent value="mundo" className="space-y-6">
          <form
            onSubmit={(event) => {
              void handleCreateLore(event);
            }}
            className="tome-panel space-y-4 rounded-xl p-5"
          >
            <h2 className="font-display text-lg font-semibold text-foreground">
              Guardar PNJ o lugar importante
            </h2>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="lore-type">Tipo</Label>
                <Select
                  value={loreType}
                  onValueChange={(value) => {
                    if (value === "npc" || value === "lugar") {
                      setLoreType(value);
                    }
                  }}
                >
                  <SelectTrigger id="lore-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="npc">PNJ (Personaje no jugador)</SelectItem>
                    <SelectItem value="lugar">Lugar importante</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="lore-name">Nombre</Label>
                <Input
                  id="lore-name"
                  required
                  value={loreName}
                  onChange={(event) => {
                    setLoreName(event.target.value);
                  }}
                  placeholder={loreType === "npc" ? "Ej. Maestre Corvus" : "Ej. Puerto Ceniza"}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="lore-subtitle">
                  {loreType === "npc" ? "Cargo o facción" : "Región o tipo"}
                </Label>
                <Input
                  id="lore-subtitle"
                  value={loreSubtitle}
                  onChange={(event) => {
                    setLoreSubtitle(event.target.value);
                  }}
                  placeholder={loreType === "npc" ? "Archivero real" : "Ciudad portuaria"}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="lore-desc">Notas y detalles</Label>
              <Textarea
                id="lore-desc"
                rows={2}
                value={loreDescription}
                onChange={(event) => {
                  setLoreDescription(event.target.value);
                }}
                placeholder="Relación con el grupo, secretos, servicios o puntos de interés..."
              />
            </div>
            <div className="flex justify-end">
              <Button variant="gold" type="submit" disabled={savingLore}>
                <Plus className="h-4 w-4" />
                {savingLore ? "Guardando..." : "Guardar entrada"}
              </Button>
            </div>
          </form>

          <div className="flex flex-wrap gap-2">
            {(["todos", "npc", "lugar"] as const).map((kind) => (
              <Button
                key={kind}
                size="sm"
                variant={loreFilter === kind ? "gold" : "outline"}
                onClick={() => {
                  setLoreFilter(kind);
                }}
              >
                {kind === "todos" ? "Todos" : kind === "npc" ? "PNJ" : "Lugares"}
              </Button>
            ))}
          </div>

          {visibleLore.length === 0 ? (
            <p className="tome-panel rounded-xl p-8 text-center text-sm text-muted-foreground">
              Todavía no hay PNJ ni lugares registrados.
            </p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {visibleLore.map((entry) => {
                const isNpc = entry.entry_type === "npc";
                const canDelete = isAdmin || entry.created_by === userId;
                return (
                  <article key={entry.id} className="tome-panel rounded-xl p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          {isNpc ? (
                            <UserRound className="h-4 w-4 shrink-0 text-primary" />
                          ) : (
                            <MapPin className="h-4 w-4 shrink-0 text-primary" />
                          )}
                          <h3 className="truncate font-display text-base font-semibold text-foreground">
                            {entry.name}
                          </h3>
                        </div>
                        {entry.subtitle !== "" && (
                          <p className="mt-0.5 text-xs text-primary">{entry.subtitle}</p>
                        )}
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <Badge variant="secondary">{isNpc ? "PNJ" : "Lugar"}</Badge>
                        {canDelete && (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => {
                              void handleDeleteLore(entry);
                            }}
                            aria-label={`Eliminar ${entry.name}`}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        )}
                      </div>
                    </div>
                    {entry.description !== "" && (
                      <p className="mt-2.5 font-lore text-sm leading-relaxed text-muted-foreground">
                        {entry.description}
                      </p>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}