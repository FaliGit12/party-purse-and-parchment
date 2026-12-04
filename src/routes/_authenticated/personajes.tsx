import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { Backpack, Pencil, Plus, Shield, Trash2, User } from "lucide-react";
import type { ReactElement, SyntheticEvent } from "react";
import { useState } from "react";
import { toast } from "sonner";

import { useCampaignContext } from "@/components/campaign-context";
import { CoinDisplay } from "@/components/coin-display";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import type { CharacterRecord } from "@/lib/campaign-queries";
import {
  campaignCharactersQueryOptions,
  campaignInventoryQueryOptions,
  logCampaignActivity,
} from "@/lib/campaign-queries";
import { getCategoryLabel, parseNonNegativeInt } from "@/lib/dnd";

export const Route = createFileRoute("/_authenticated/personajes")({
  head: () => ({
    meta: [
      { title: "Jugadores y personajes — Caminantes del horizonte" },
      { name: "description", content: "Gestiona los personajes de la campaña, sus monedas y su equipo." },
      { property: "og:title", content: "Jugadores y personajes — Caminantes del horizonte" },
      {
        property: "og:description",
        content: "Gestiona los personajes de la campaña, sus monedas y su equipo.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CharactersPage,
});

interface CharacterFormValues {
  name: string;
  playerName: string;
  race: string;
  characterClass: string;
  level: string;
  description: string;
  gold: string;
  silver: string;
  copper: string;
}

const EMPTY_FORM: CharacterFormValues = {
  name: "",
  playerName: "",
  race: "",
  characterClass: "",
  level: "1",
  description: "",
  gold: "0",
  silver: "0",
  copper: "0",
};

function CharactersPage(): ReactElement {
  const { campaign, userId, email, isAdmin } = useCampaignContext();
  const queryClient = useQueryClient();

  const charactersQuery = useQuery(campaignCharactersQueryOptions(campaign.id));
  const inventoryQuery = useQuery(campaignInventoryQueryOptions(campaign.id));

  const characters = charactersQuery.data ?? [];
  const items = inventoryQuery.data ?? [];

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<CharacterRecord | null>(null);
  const [form, setForm] = useState<CharacterFormValues>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  function openCreate(): void {
    setEditing(null);
    setForm(EMPTY_FORM);
    setDialogOpen(true);
  }

  function openEdit(character: CharacterRecord): void {
    setEditing(character);
    setForm({
      name: character.name,
      playerName: character.player_name,
      race: character.race,
      characterClass: character.character_class,
      level: String(character.level),
      description: character.description,
      gold: String(character.gold),
      silver: String(character.silver),
      copper: String(character.copper),
    });
    setDialogOpen(true);
  }

  async function handleSubmit(event: SyntheticEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const name = form.name.trim();
    const playerName = form.playerName.trim();
    const race = form.race.trim();
    const characterClass = form.characterClass.trim();
    const parsedLevel = Math.trunc(Number(form.level));

    if (name === "" || playerName === "" || race === "" || characterClass === "") {
      toast.error("Completa el nombre del personaje, jugador, raza y clase.");
      return;
    }
    if (Number.isNaN(parsedLevel) || parsedLevel < 1 || parsedLevel > 20) {
      toast.error("El nivel debe estar entre 1 y 20.");
      return;
    }

    const gold = parseNonNegativeInt(form.gold);
    const silver = parseNonNegativeInt(form.silver);
    const copper = parseNonNegativeInt(form.copper);

    setSaving(true);
    if (editing === null) {
      const { error } = await supabase.from("characters").insert({
        campaign_id: campaign.id,
        user_id: userId,
        name,
        player_name: playerName,
        race,
        character_class: characterClass,
        level: parsedLevel,
        description: form.description.trim(),
        gold,
        silver,
        copper,
      });
      setSaving(false);
      if (error !== null) {
        toast.error(error.message);
        return;
      }
      await logCampaignActivity({
        campaignId: campaign.id,
        actorId: userId,
        actorLabel: email,
        actionType: "personaje",
        summary: `Creó al personaje ${name} (${race} ${characterClass}, nivel ${parsedLevel}).`,
      });
      toast.success(`${name} se ha unido al grupo.`);
    } else {
      const { error } = await supabase
        .from("characters")
        .update({
          name,
          player_name: playerName,
          race,
          character_class: characterClass,
          level: parsedLevel,
          description: form.description.trim(),
          gold,
          silver,
          copper,
        })
        .eq("id", editing.id);
      setSaving(false);
      if (error !== null) {
        toast.error(error.message);
        return;
      }
      await logCampaignActivity({
        campaignId: campaign.id,
        actorId: userId,
        actorLabel: email,
        actionType: "personaje",
        summary: `Actualizó la ficha de ${name} (nivel ${parsedLevel}).`,
      });
      toast.success(`Ficha de ${name} actualizada.`);
    }

    setDialogOpen(false);
    await queryClient.invalidateQueries({ queryKey: ["campaign", campaign.id] });
  }

  async function handleDelete(character: CharacterRecord): Promise<void> {
    const { error } = await supabase.from("characters").delete().eq("id", character.id);
    if (error !== null) {
      toast.error(error.message);
      return;
    }
    await logCampaignActivity({
      campaignId: campaign.id,
      actorId: userId,
      actorLabel: email,
      actionType: "personaje",
      summary: `Eliminó al personaje ${character.name}.`,
    });
    toast.success(`${character.name} eliminado.`);
    await queryClient.invalidateQueries({ queryKey: ["campaign", campaign.id] });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-foreground">
            Jugadores y personajes
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Crea y edita tus aventureros. El Dungeon Master puede administrar cualquier ficha.
          </p>
        </div>
        <Button variant="gold" onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Nuevo personaje
        </Button>
      </div>

      {characters.length === 0 ? (
        <div className="tome-panel rounded-xl px-6 py-12 text-center">
          <Shield className="mx-auto h-10 w-10 text-primary" />
          <h2 className="mt-3 font-display text-xl font-semibold text-foreground">
            Aún no hay aventureros en la compañía
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Crea el primer personaje para registrar sus monedas y su inventario individual.
          </p>
          <Button variant="gold" onClick={openCreate} className="mt-5">
            <Plus className="h-4 w-4" />
            Crear primer personaje
          </Button>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {characters.map((character) => {
            const canManage = isAdmin || character.user_id === userId;
            const charItems = items.filter((item) => item.character_id === character.id);
            const isExpanded = expandedId === character.id;
            return (
              <article key={character.id} className="tome-panel flex flex-col rounded-xl p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-xl font-bold text-foreground">
                        {character.name}
                      </h2>
                      <Badge variant="gold">Nivel {character.level}</Badge>
                    </div>
                    <p className="mt-1 text-sm text-primary">
                      {character.race} · {character.character_class}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                      <User className="h-3.5 w-3.5" />
                      Jugador: {character.player_name}
                    </p>
                  </div>
                  {canManage && (
                    <div className="flex shrink-0 items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                          openEdit(character);
                        }}
                        aria-label={`Editar ${character.name}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                          void handleDelete(character);
                        }}
                        aria-label={`Eliminar ${character.name}`}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  )}
                </div>

                {character.description !== "" && (
                  <p className="mt-3 font-lore text-sm leading-relaxed text-muted-foreground">
                    {character.description}
                  </p>
                )}

                <div className="mt-4">
                  <CoinDisplay
                    pouch={{
                      gold: character.gold,
                      silver: character.silver,
                      copper: character.copper,
                    }}
                  />
                </div>

                <div className="my-4 gold-rule" />

                <div className="flex items-center justify-between gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setExpandedId(isExpanded ? null : character.id);
                    }}
                  >
                    <Backpack className="h-4 w-4 text-primary" />
                    Inventario ({charItems.length})
                  </Button>
                  <Button variant="outline" size="sm" asChild>
                    <Link to="/inventario">Gestionar equipo</Link>
                  </Button>
                </div>

                {isExpanded && (
                  <div className="mt-3 space-y-2 rounded-lg border border-border/70 bg-background/40 p-3">
                    {charItems.length === 0 ? (
                      <p className="text-xs text-muted-foreground">
                        Este personaje no lleva objetos asignados todavía.
                      </p>
                    ) : (
                      charItems.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-2 text-xs"
                        >
                          <span className="truncate text-foreground">
                            {item.quantity}× {item.name}
                          </span>
                          <Badge variant="outline">{getCategoryLabel(item.category)}</Badge>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display">
              {editing === null ? "Nuevo personaje" : `Editar a ${editing.name}`}
            </DialogTitle>
            <DialogDescription>
              Registra los datos del aventurero y su bolsa inicial de monedas.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={(event) => {
              void handleSubmit(event);
            }}
            className="space-y-4"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="char-name">Nombre del personaje</Label>
                <Input
                  id="char-name"
                  required
                  value={form.name}
                  onChange={(event) => {
                    setForm({ ...form, name: event.target.value });
                  }}
                  placeholder="Ej. Lyra Vientoestelar"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="char-player">Nombre del jugador</Label>
                <Input
                  id="char-player"
                  required
                  value={form.playerName}
                  onChange={(event) => {
                    setForm({ ...form, playerName: event.target.value });
                  }}
                  placeholder="Ej. Marta"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="char-race">Raza</Label>
                <Input
                  id="char-race"
                  required
                  value={form.race}
                  onChange={(event) => {
                    setForm({ ...form, race: event.target.value });
                  }}
                  placeholder="Elfa, Enano..."
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="char-class">Clase</Label>
                <Input
                  id="char-class"
                  required
                  value={form.characterClass}
                  onChange={(event) => {
                    setForm({ ...form, characterClass: event.target.value });
                  }}
                  placeholder="Exploradora, Clérigo..."
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="char-level">Nivel (1–20)</Label>
                <Input
                  id="char-level"
                  type="number"
                  min={1}
                  max={20}
                  required
                  value={form.level}
                  onChange={(event) => {
                    setForm({ ...form, level: event.target.value });
                  }}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="char-desc">Descripción e historia</Label>
              <Textarea
                id="char-desc"
                rows={3}
                value={form.description}
                onChange={(event) => {
                  setForm({ ...form, description: event.target.value });
                }}
                placeholder="Rasgos, trasfondo o notas relevantes del personaje..."
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="char-gold">Oro (PO)</Label>
                <Input
                  id="char-gold"
                  type="number"
                  min={0}
                  value={form.gold}
                  onChange={(event) => {
                    setForm({ ...form, gold: event.target.value });
                  }}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="char-silver">Plata (PP)</Label>
                <Input
                  id="char-silver"
                  type="number"
                  min={0}
                  value={form.silver}
                  onChange={(event) => {
                    setForm({ ...form, silver: event.target.value });
                  }}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="char-copper">Cobre (PC)</Label>
                <Input
                  id="char-copper"
                  type="number"
                  min={0}
                  value={form.copper}
                  onChange={(event) => {
                    setForm({ ...form, copper: event.target.value });
                  }}
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  setDialogOpen(false);
                }}
              >
                Cancelar
              </Button>
              <Button variant="gold" type="submit" disabled={saving}>
                {saving ? "Guardando..." : editing === null ? "Crear personaje" : "Guardar cambios"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}