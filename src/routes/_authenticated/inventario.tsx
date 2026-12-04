import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { ArrowLeftRight, Backpack, Minus, Pencil, Plus, Trash2 } from "lucide-react";
import type { ReactElement, SyntheticEvent } from "react";
import { useState } from "react";
import { toast } from "sonner";

import { useCampaignContext } from "@/components/campaign-context";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import type { InventoryItemRecord } from "@/lib/campaign-queries";
import {
  campaignCharactersQueryOptions,
  campaignInventoryQueryOptions,
  logCampaignActivity,
} from "@/lib/campaign-queries";
import type { InventoryCategory } from "@/lib/dnd";
import {
  INVENTORY_CATEGORIES,
  getCategoryLabel,
  isInventoryCategory,
  parseNonNegativeInt,
  parseNonNegativeNumber,
} from "@/lib/dnd";

const SHARED_OWNER_KEY = "__shared__";
const ALL_OWNERS_KEY = "__all__";

export const Route = createFileRoute("/_authenticated/inventario")({
  head: () => ({
    meta: [
      { title: "Inventario — Caminantes del horizonte" },
      {
        name: "description",
        content: "Inventario compartido del grupo e inventario individual con transferencias entre personajes.",
      },
      { property: "og:title", content: "Inventario — Caminantes del horizonte" },
      {
        property: "og:description",
        content: "Inventario compartido del grupo e inventario individual con transferencias entre personajes.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: InventoryPage,
});

interface ItemFormValues {
  ownerKey: string;
  name: string;
  description: string;
  category: InventoryCategory;
  quantity: string;
  weight: string;
  valueGold: string;
}

const INITIAL_ITEM_FORM: ItemFormValues = {
  ownerKey: SHARED_OWNER_KEY,
  name: "",
  description: "",
  category: "armas",
  quantity: "1",
  weight: "0",
  valueGold: "0",
};

function InventoryPage(): ReactElement {
  const { campaign, userId, email, isAdmin } = useCampaignContext();
  const queryClient = useQueryClient();

  const charactersQuery = useQuery(campaignCharactersQueryOptions(campaign.id));
  const inventoryQuery = useQuery(campaignInventoryQueryOptions(campaign.id));

  const characters = charactersQuery.data ?? [];
  const items = inventoryQuery.data ?? [];

  const [selectedOwner, setSelectedOwner] = useState<string>(SHARED_OWNER_KEY);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  const [itemDialogOpen, setItemDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItemRecord | null>(null);
  const [itemForm, setItemForm] = useState<ItemFormValues>(INITIAL_ITEM_FORM);
  const [savingItem, setSavingItem] = useState(false);

  const [transferItem, setTransferItem] = useState<InventoryItemRecord | null>(null);
  const [transferTarget, setTransferTarget] = useState<string>(SHARED_OWNER_KEY);
  const [transferQty, setTransferQty] = useState<string>("1");
  const [transferring, setTransferring] = useState(false);

  const manageableCharacters = characters.filter((character) => isAdmin || character.user_id === userId);

  function canEditItem(item: InventoryItemRecord): boolean {
    if (isAdmin || item.character_id === null) {
      return true;
    }
    const owner = characters.find((character) => character.id === item.character_id);
    return owner !== undefined && owner.user_id === userId;
  }

  function getOwnerLabel(characterId: string | null): string {
    if (characterId === null) {
      return "Inventario compartido";
    }
    const found = characters.find((character) => character.id === characterId);
    return found === undefined ? "Personaje" : found.name;
  }

  const filteredItems = items.filter((item) => {
    const ownerMatch =
      selectedOwner === ALL_OWNERS_KEY ||
      (selectedOwner === SHARED_OWNER_KEY
        ? item.character_id === null
        : item.character_id === selectedOwner);
    const categoryMatch = selectedCategory === "all" || item.category === selectedCategory;
    return ownerMatch && categoryMatch;
  });

  const viewWeight = filteredItems.reduce(
    (acc, item) => acc + item.weight * item.quantity,
    0,
  );
  const viewValue = filteredItems.reduce(
    (acc, item) => acc + item.value_gold * item.quantity,
    0,
  );

  function openAddDialog(): void {
    setEditingItem(null);
    const defaultOwner =
      selectedOwner === ALL_OWNERS_KEY || selectedOwner === SHARED_OWNER_KEY
        ? SHARED_OWNER_KEY
        : manageableCharacters.some((character) => character.id === selectedOwner)
          ? selectedOwner
          : SHARED_OWNER_KEY;
    setItemForm({ ...INITIAL_ITEM_FORM, ownerKey: defaultOwner });
    setItemDialogOpen(true);
  }

  function openEditDialog(item: InventoryItemRecord): void {
    setEditingItem(item);
    setItemForm({
      ownerKey: item.character_id ?? SHARED_OWNER_KEY,
      name: item.name,
      description: item.description,
      category: isInventoryCategory(item.category) ? item.category : "otros",
      quantity: String(item.quantity),
      weight: String(item.weight),
      valueGold: String(item.value_gold),
    });
    setItemDialogOpen(true);
  }

  function openTransferDialog(item: InventoryItemRecord): void {
    setTransferItem(item);
    setTransferQty("1");
    if (item.character_id === null) {
      const firstChar = characters[0];
      setTransferTarget(firstChar === undefined ? SHARED_OWNER_KEY : firstChar.id);
    } else {
      setTransferTarget(SHARED_OWNER_KEY);
    }
  }

  async function handleSaveItem(event: SyntheticEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const cleanName = itemForm.name.trim();
    const quantity = parseNonNegativeInt(itemForm.quantity);
    const weight = parseNonNegativeNumber(itemForm.weight);
    const valueGold = parseNonNegativeNumber(itemForm.valueGold);

    if (cleanName === "") {
      toast.error("Indica el nombre del objeto.");
      return;
    }
    if (quantity < 1) {
      toast.error("La cantidad debe ser al menos 1.");
      return;
    }

    const targetCharacterId =
      itemForm.ownerKey === SHARED_OWNER_KEY ? null : itemForm.ownerKey;

    setSavingItem(true);
    if (editingItem === null) {
      const { error } = await supabase.from("inventory_items").insert({
        campaign_id: campaign.id,
        character_id: targetCharacterId,
        name: cleanName,
        description: itemForm.description.trim(),
        category: itemForm.category,
        quantity,
        weight,
        value_gold: valueGold,
        updated_by: userId,
      });
      setSavingItem(false);
      if (error !== null) {
        toast.error(error.message);
        return;
      }
      await logCampaignActivity({
        campaignId: campaign.id,
        actorId: userId,
        actorLabel: email,
        actionType: "inventario",
        summary: `Añadió ${quantity} × ${cleanName} en ${getOwnerLabel(targetCharacterId)}.`,
      });
      toast.success(`${cleanName} añadido al inventario.`);
    } else {
      const { error } = await supabase
        .from("inventory_items")
        .update({
          character_id: targetCharacterId,
          name: cleanName,
          description: itemForm.description.trim(),
          category: itemForm.category,
          quantity,
          weight,
          value_gold: valueGold,
          updated_by: userId,
        })
        .eq("id", editingItem.id);
      setSavingItem(false);
      if (error !== null) {
        toast.error(error.message);
        return;
      }
      await logCampaignActivity({
        campaignId: campaign.id,
        actorId: userId,
        actorLabel: email,
        actionType: "inventario",
        summary: `Editó ${cleanName} (${quantity} uds.) en ${getOwnerLabel(targetCharacterId)}.`,
      });
      toast.success(`${cleanName} actualizado.`);
    }

    setItemDialogOpen(false);
    await queryClient.invalidateQueries({ queryKey: ["campaign", campaign.id] });
  }

  async function handleQuantityDelta(item: InventoryItemRecord, delta: number): Promise<void> {
    const nextQty = item.quantity + delta;
    if (nextQty < 1) {
      return;
    }
    const { error } = await supabase
      .from("inventory_items")
      .update({ quantity: nextQty, updated_by: userId })
      .eq("id", item.id);
    if (error !== null) {
      toast.error(error.message);
      return;
    }
    await queryClient.invalidateQueries({ queryKey: ["campaign", campaign.id] });
  }

  async function handleDeleteItem(item: InventoryItemRecord): Promise<void> {
    const { error } = await supabase.from("inventory_items").delete().eq("id", item.id);
    if (error !== null) {
      toast.error(error.message);
      return;
    }
    await logCampaignActivity({
      campaignId: campaign.id,
      actorId: userId,
      actorLabel: email,
      actionType: "inventario",
      summary: `Eliminó ${item.quantity} × ${item.name} de ${getOwnerLabel(item.character_id)}.`,
    });
    toast.success(`${item.name} eliminado.`);
    await queryClient.invalidateQueries({ queryKey: ["campaign", campaign.id] });
  }

  async function handleTransferSubmit(event: SyntheticEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (transferItem === null) {
      return;
    }
    const qty = parseNonNegativeInt(transferQty);
    if (qty < 1 || qty > transferItem.quantity) {
      toast.error(`Indica una cantidad entre 1 y ${transferItem.quantity}.`);
      return;
    }

    setTransferring(true);
    const rpcResult =
      transferTarget === SHARED_OWNER_KEY
        ? await supabase.rpc("transfer_campaign_item", {
            _item_id: transferItem.id,
            _quantity: qty,
          })
        : await supabase.rpc("transfer_campaign_item", {
            _item_id: transferItem.id,
            _quantity: qty,
            _target_character_id: transferTarget,
          });
    setTransferring(false);

    if (rpcResult.error !== null) {
      toast.error(rpcResult.error.message);
      return;
    }
    toast.success(`Transferido ${qty} × ${transferItem.name}.`);
    setTransferItem(null);
    await queryClient.invalidateQueries({ queryKey: ["campaign", campaign.id] });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-foreground">Inventario</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Gestiona el alijo compartido del grupo, el equipo individual y las transferencias.
          </p>
        </div>
        <Button variant="gold" onClick={openAddDialog}>
          <Plus className="h-4 w-4" />
          Añadir objeto
        </Button>
      </div>

      <div className="tome-panel flex flex-col gap-4 rounded-xl p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="grid flex-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <Label htmlFor="owner-filter" className="text-xs uppercase tracking-wider text-muted-foreground">
              Alijo / Personaje
            </Label>
            <Select value={selectedOwner} onValueChange={setSelectedOwner}>
              <SelectTrigger id="owner-filter">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={SHARED_OWNER_KEY}>Inventario compartido del grupo</SelectItem>
                <SelectItem value={ALL_OWNERS_KEY}>Todos los inventarios</SelectItem>
                {characters.map((character) => (
                  <SelectItem key={character.id} value={character.id}>
                    {character.name} ({character.player_name})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="cat-filter" className="text-xs uppercase tracking-wider text-muted-foreground">
              Categoría
            </Label>
            <Select value={selectedCategory} onValueChange={setSelectedCategory}>
              <SelectTrigger id="cat-filter">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas las categorías</SelectItem>
                {INVENTORY_CATEGORIES.map((category) => (
                  <SelectItem key={category.value} value={category.value}>
                    {category.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex flex-wrap gap-4 border-t border-border/60 pt-3 text-sm tabular-nums sm:border-t-0 sm:border-l sm:pt-0 sm:pl-4">
          <div>
            <p className="text-xs text-muted-foreground">Peso visible</p>
            <p className="font-semibold text-foreground">
              {viewWeight.toLocaleString("es-ES", { maximumFractionDigits: 1 })} lb
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Valor estimado</p>
            <p className="font-semibold text-gold-coin">
              {viewValue.toLocaleString("es-ES", { maximumFractionDigits: 1 })} PO
            </p>
          </div>
        </div>
      </div>

      {filteredItems.length === 0 ? (
        <div className="tome-panel rounded-xl px-6 py-12 text-center">
          <Backpack className="mx-auto h-10 w-10 text-primary" />
          <h2 className="mt-3 font-display text-lg font-semibold text-foreground">
            No hay objetos en esta vista
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Añade armas, armaduras, pociones, objetos mágicos o suministros para empezar.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredItems.map((item) => {
            const editable = canEditItem(item);
            const isMagic = item.category === "objetos_magicos";
            return (
              <div
                key={item.id}
                className="tome-panel flex flex-col gap-3 rounded-xl p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-base font-semibold text-foreground">
                      {item.name}
                    </h3>
                    <Badge variant={isMagic ? "arcane" : "secondary"}>
                      {getCategoryLabel(item.category)}
                    </Badge>
                    {selectedOwner === ALL_OWNERS_KEY && (
                      <Badge variant="outline">{getOwnerLabel(item.character_id)}</Badge>
                    )}
                  </div>
                  {item.description !== "" && (
                    <p className="font-lore text-sm text-muted-foreground">{item.description}</p>
                  )}
                  <div className="flex flex-wrap gap-4 text-xs tabular-nums text-muted-foreground">
                    <span>Peso: {item.weight} lb/ud.</span>
                    <span>Valor: {item.value_gold} PO/ud.</span>
                    <span className="text-gold-coin">
                      Total: {(item.value_gold * item.quantity).toLocaleString("es-ES", { maximumFractionDigits: 2 })} PO
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center rounded-md border border-border bg-background/60">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      disabled={!editable || item.quantity <= 1}
                      onClick={() => {
                        void handleQuantityDelta(item, -1);
                      }}
                      aria-label={`Reducir cantidad de ${item.name}`}
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </Button>
                    <span className="min-w-8 px-1 text-center text-sm font-semibold tabular-nums">
                      {item.quantity}
                    </span>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      disabled={!editable}
                      onClick={() => {
                        void handleQuantityDelta(item, 1);
                      }}
                      aria-label={`Aumentar cantidad de ${item.name}`}
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </Button>
                  </div>

                  {editable && (
                    <>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={characters.length === 0 && item.character_id === null}
                        onClick={() => {
                          openTransferDialog(item);
                        }}
                      >
                        <ArrowLeftRight className="h-3.5 w-3.5 text-primary" />
                        Transferir
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                          openEditDialog(item);
                        }}
                        aria-label={`Editar ${item.name}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                          void handleDeleteItem(item);
                        }}
                        aria-label={`Eliminar ${item.name}`}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Dialog open={itemDialogOpen} onOpenChange={setItemDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display">
              {editingItem === null ? "Añadir objeto" : `Editar ${editingItem.name}`}
            </DialogTitle>
            <DialogDescription>
              Define la ubicación, categoría, cantidad, peso y valor en piezas de oro.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={(event) => {
              void handleSaveItem(event);
            }}
            className="space-y-4"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="item-owner">Ubicación</Label>
                <Select
                  value={itemForm.ownerKey}
                  onValueChange={(value) => {
                    setItemForm({ ...itemForm, ownerKey: value });
                  }}
                >
                  <SelectTrigger id="item-owner">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={SHARED_OWNER_KEY}>Inventario compartido</SelectItem>
                    {manageableCharacters.map((character) => (
                      <SelectItem key={character.id} value={character.id}>
                        {character.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="item-category">Categoría</Label>
                <Select
                  value={itemForm.category}
                  onValueChange={(value) => {
                    if (isInventoryCategory(value)) {
                      setItemForm({ ...itemForm, category: value });
                    }
                  }}
                >
                  <SelectTrigger id="item-category">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {INVENTORY_CATEGORIES.map((category) => (
                      <SelectItem key={category.value} value={category.value}>
                        {category.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="item-name">Nombre del objeto</Label>
              <Input
                id="item-name"
                required
                value={itemForm.name}
                onChange={(event) => {
                  setItemForm({ ...itemForm, name: event.target.value });
                }}
                placeholder="Ej. Poción de curación, Espada larga +1..."
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="item-desc">Descripción</Label>
              <Textarea
                id="item-desc"
                rows={2}
                value={itemForm.description}
                onChange={(event) => {
                  setItemForm({ ...itemForm, description: event.target.value });
                }}
                placeholder="Propiedades, daño, notas o procedencia..."
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="item-qty">Cantidad</Label>
                <Input
                  id="item-qty"
                  type="number"
                  min={1}
                  required
                  value={itemForm.quantity}
                  onChange={(event) => {
                    setItemForm({ ...itemForm, quantity: event.target.value });
                  }}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="item-weight">Peso (lb)</Label>
                <Input
                  id="item-weight"
                  type="number"
                  step="0.1"
                  min={0}
                  value={itemForm.weight}
                  onChange={(event) => {
                    setItemForm({ ...itemForm, weight: event.target.value });
                  }}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="item-value">Valor (PO)</Label>
                <Input
                  id="item-value"
                  type="number"
                  step="0.1"
                  min={0}
                  value={itemForm.valueGold}
                  onChange={(event) => {
                    setItemForm({ ...itemForm, valueGold: event.target.value });
                  }}
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  setItemDialogOpen(false);
                }}
              >
                Cancelar
              </Button>
              <Button variant="gold" type="submit" disabled={savingItem}>
                {savingItem ? "Guardando..." : editingItem === null ? "Añadir" : "Guardar cambios"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={transferItem !== null}
        onOpenChange={(open) => {
          if (!open) {
            setTransferItem(null);
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display">Transferir objeto</DialogTitle>
            <DialogDescription>
              {transferItem === null
                ? ""
                : `Mover «${transferItem.name}» desde ${getOwnerLabel(transferItem.character_id)}.`}
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={(event) => {
              void handleTransferSubmit(event);
            }}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor="transfer-target">Destino</Label>
              <Select value={transferTarget} onValueChange={setTransferTarget}>
                <SelectTrigger id="transfer-target">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {transferItem?.character_id !== null && (
                    <SelectItem value={SHARED_OWNER_KEY}>Inventario compartido del grupo</SelectItem>
                  )}
                  {characters
                    .filter((character) => character.id !== transferItem?.character_id)
                    .map((character) => (
                      <SelectItem key={character.id} value={character.id}>
                        {character.name} ({character.player_name})
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="transfer-qty">
                Cantidad (disponible: {transferItem?.quantity ?? 1})
              </Label>
              <Input
                id="transfer-qty"
                type="number"
                min={1}
                max={transferItem?.quantity ?? 1}
                required
                value={transferQty}
                onChange={(event) => {
                  setTransferQty(event.target.value);
                }}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  setTransferItem(null);
                }}
              >
                Cancelar
              </Button>
              <Button variant="gold" type="submit" disabled={transferring}>
                {transferring ? "Transfiriendo..." : "Confirmar transferencia"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}