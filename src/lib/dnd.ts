export type InventoryCategory =
  | "armas"
  | "armaduras"
  | "pociones"
  | "objetos_magicos"
  | "materiales"
  | "otros";

export type TransactionKind = "compra" | "venta" | "recompensa" | "gasto";

export type QuestStatus = "activa" | "completada";

export type LoreKind = "npc" | "lugar";

export interface CoinPouch {
  gold: number;
  silver: number;
  copper: number;
}

export const INVENTORY_CATEGORIES: ReadonlyArray<{
  value: InventoryCategory;
  label: string;
}> = [
  { value: "armas", label: "Armas" },
  { value: "armaduras", label: "Armaduras" },
  { value: "pociones", label: "Pociones" },
  { value: "objetos_magicos", label: "Objetos mágicos" },
  { value: "materiales", label: "Materiales" },
  { value: "otros", label: "Otros" },
];

export const TRANSACTION_KINDS: ReadonlyArray<{
  value: TransactionKind;
  label: string;
  direction: "in" | "out";
}> = [
  { value: "recompensa", label: "Recompensa", direction: "in" },
  { value: "venta", label: "Venta", direction: "in" },
  { value: "compra", label: "Compra", direction: "out" },
  { value: "gasto", label: "Gasto", direction: "out" },
];

export function getCategoryLabel(category: string): string {
  const match = INVENTORY_CATEGORIES.find((entry) => entry.value === category);
  return match === undefined ? "Otros" : match.label;
}

export function getTransactionLabel(kind: string): string {
  const match = TRANSACTION_KINDS.find((entry) => entry.value === kind);
  return match === undefined ? kind : match.label;
}

export function isIncomingTransaction(kind: string): boolean {
  return kind === "venta" || kind === "recompensa";
}

export function isInventoryCategory(value: string): value is InventoryCategory {
  return INVENTORY_CATEGORIES.some((entry) => entry.value === value);
}

export function isTransactionKind(value: string): value is TransactionKind {
  return TRANSACTION_KINDS.some((entry) => entry.value === value);
}

// Convert a D&D coin pouch (1 PO = 10 PP = 100 PC) to total copper pieces.
export function pouchToCopper(pouch: CoinPouch): number {
  return pouch.gold * 100 + pouch.silver * 10 + pouch.copper;
}

// Convert total copper pieces into normalized gold, silver and copper coins.
export function copperToPouch(totalCopper: number): CoinPouch {
  const safe = Math.max(0, Math.trunc(totalCopper));
  const gold = Math.floor(safe / 100);
  const silver = Math.floor((safe % 100) / 10);
  const copper = safe % 10;
  return { gold, silver, copper };
}

// Sum multiple pouches keeping each denomination exact.
export function sumPouches(pouches: ReadonlyArray<CoinPouch>): CoinPouch {
  return pouches.reduce<CoinPouch>(
    (acc, pouch) => ({
      gold: acc.gold + pouch.gold,
      silver: acc.silver + pouch.silver,
      copper: acc.copper + pouch.copper,
    }),
    { gold: 0, silver: 0, copper: 0 },
  );
}

// Format total wealth as gold-piece equivalent (e.g. "142,50 PO").
export function formatGoldEquivalent(pouch: CoinPouch): string {
  const goldValue = pouchToCopper(pouch) / 100;
  return `${goldValue.toLocaleString("es-ES", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })} PO`;
}

// Apply a D&D transaction to a pouch using the same change-making rule as the database.
export function previewTransactionBalance(
  current: CoinPouch,
  kind: TransactionKind,
  delta: CoinPouch,
): CoinPouch | null {
  if (delta.gold < 0 || delta.silver < 0 || delta.copper < 0) {
    return null;
  }
  const deltaCopper = pouchToCopper(delta);
  if (deltaCopper <= 0) {
    return null;
  }
  if (kind === "venta" || kind === "recompensa") {
    return {
      gold: current.gold + delta.gold,
      silver: current.silver + delta.silver,
      copper: current.copper + delta.copper,
    };
  }
  const currentCopper = pouchToCopper(current);
  if (currentCopper < deltaCopper) {
    return null;
  }
  if (
    current.gold >= delta.gold &&
    current.silver >= delta.silver &&
    current.copper >= delta.copper
  ) {
    return {
      gold: current.gold - delta.gold,
      silver: current.silver - delta.silver,
      copper: current.copper - delta.copper,
    };
  }
  return copperToPouch(currentCopper - deltaCopper);
}

// Generate a readable private campaign invite code.
export function generateInviteCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  let suffix = "";
  for (const byte of bytes) {
    const char = alphabet[byte % alphabet.length] ?? "X";
    suffix += char;
  }
  return `HORIZONTE-${suffix}`;
}

export function parseNonNegativeInt(raw: string): number {
  const parsed = Math.trunc(Number(raw));
  if (Number.isNaN(parsed) || parsed < 0) {
    return 0;
  }
  return parsed;
}

export function parseNonNegativeNumber(raw: string): number {
  const normalized = raw.replace(",", ".");
  const parsed = Number(normalized);
  if (Number.isNaN(parsed) || parsed < 0) {
    return 0;
  }
  return Math.round(parsed * 100) / 100;
}

export function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return date.toLocaleDateString("es-ES", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return date.toLocaleString("es-ES", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}