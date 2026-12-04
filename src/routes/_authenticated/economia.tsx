import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { ArrowDownLeft, ArrowUpRight, Coins, History, Landmark } from "lucide-react";
import type { ReactElement, SyntheticEvent } from "react";
import { useState } from "react";
import { toast } from "sonner";

import { useCampaignContext } from "@/components/campaign-context";
import { CoinDisplay } from "@/components/coin-display";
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
import { supabase } from "@/integrations/supabase/client";
import {
  campaignCharactersQueryOptions,
  campaignTransactionsQueryOptions,
} from "@/lib/campaign-queries";
import type { CoinPouch, TransactionKind } from "@/lib/dnd";
import {
  TRANSACTION_KINDS,
  formatDateTime,
  formatGoldEquivalent,
  getTransactionLabel,
  isIncomingTransaction,
  isTransactionKind,
  parseNonNegativeInt,
  previewTransactionBalance,
  sumPouches,
} from "@/lib/dnd";

const SHARED_TREASURY_KEY = "__treasury__";

export const Route = createFileRoute("/_authenticated/economia")({
  head: () => ({
    meta: [
      { title: "Economía — Caminantes del horizonte" },
      {
        name: "description",
        content:
          "Tesoro compartido, bolsas individuales en oro, plata y cobre e historial automático de transacciones.",
      },
      { property: "og:title", content: "Economía — Caminantes del horizonte" },
      {
        property: "og:description",
        content: "Tesoro compartido, bolsas individuales e historial de transacciones.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: EconomyPage,
});

function EconomyPage(): ReactElement {
  const { campaign, userId, isAdmin } = useCampaignContext();
  const queryClient = useQueryClient();

  const charactersQuery = useQuery(campaignCharactersQueryOptions(campaign.id));
  const transactionsQuery = useQuery(campaignTransactionsQueryOptions(campaign.id));

  const characters = charactersQuery.data ?? [];
  const transactions = transactionsQuery.data ?? [];

  const [targetKey, setTargetKey] = useState<string>(SHARED_TREASURY_KEY);
  const [txType, setTxType] = useState<TransactionKind>("recompensa");
  const [description, setDescription] = useState("");
  const [gold, setGold] = useState("0");
  const [silver, setSilver] = useState("0");
  const [copper, setCopper] = useState("0");
  const [submitting, setSubmitting] = useState(false);
  const [historyFilter, setHistoryFilter] = useState<string>("all");

  const manageableCharacters = characters.filter((character) => isAdmin || character.user_id === userId);

  const treasuryPouch: CoinPouch = {
    gold: campaign.treasury_gold,
    silver: campaign.treasury_silver,
    copper: campaign.treasury_copper,
  };
  const partyTotalPouch = sumPouches([
    treasuryPouch,
    ...characters.map((character) => ({
      gold: character.gold,
      silver: character.silver,
      copper: character.copper,
    })),
  ]);

  const selectedCharacter =
    targetKey === SHARED_TREASURY_KEY
      ? null
      : (characters.find((character) => character.id === targetKey) ?? null);

  const currentTargetPouch: CoinPouch =
    selectedCharacter === null
      ? treasuryPouch
      : {
          gold: selectedCharacter.gold,
          silver: selectedCharacter.silver,
          copper: selectedCharacter.copper,
        };

  const deltaPouch: CoinPouch = {
    gold: parseNonNegativeInt(gold),
    silver: parseNonNegativeInt(silver),
    copper: parseNonNegativeInt(copper),
  };
  const nextBalancePreview = previewTransactionBalance(currentTargetPouch, txType, deltaPouch);

  function getTargetLabel(characterId: string | null): string {
    if (characterId === null) {
      return "Tesoro compartido";
    }
    const found = characters.find((character) => character.id === characterId);
    return found === undefined ? "Personaje" : found.name;
  }

  async function handleSubmit(event: SyntheticEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const cleanDesc = description.trim();
    if (cleanDesc === "") {
      toast.error("Describe la compra, venta, recompensa o gasto.");
      return;
    }
    if (deltaPouch.gold === 0 && deltaPouch.silver === 0 && deltaPouch.copper === 0) {
      toast.error("Indica al menos una moneda en la operación.");
      return;
    }
    if (nextBalancePreview === null) {
      toast.error("Fondos insuficientes para realizar esta operación.");
      return;
    }

    setSubmitting(true);
    const rpcResult =
      targetKey === SHARED_TREASURY_KEY
        ? await supabase.rpc("record_campaign_transaction", {
            _campaign_id: campaign.id,
            _transaction_type: txType,
            _description: cleanDesc,
            _gold: deltaPouch.gold,
            _silver: deltaPouch.silver,
            _copper: deltaPouch.copper,
          })
        : await supabase.rpc("record_campaign_transaction", {
            _campaign_id: campaign.id,
            _transaction_type: txType,
            _description: cleanDesc,
            _gold: deltaPouch.gold,
            _silver: deltaPouch.silver,
            _copper: deltaPouch.copper,
            _character_id: targetKey,
          });
    setSubmitting(false);

    if (rpcResult.error !== null) {
      toast.error(rpcResult.error.message);
      return;
    }

    setDescription("");
    setGold("0");
    setSilver("0");
    setCopper("0");
    toast.success("Operación registrada y monedas actualizadas.");
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["campaign-access"] }),
      queryClient.invalidateQueries({ queryKey: ["campaign", campaign.id] }),
    ]);
  }

  const filteredTransactions = transactions.filter(
    (tx) => historyFilter === "all" || tx.transaction_type === historyFilter,
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-foreground">Economía y tesoro</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Registra compras, ventas, recompensas y gastos. El saldo correspondiente se actualiza
          automáticamente (1 PO = 10 PP = 100 PC).
        </p>
      </div>

      <section className="grid gap-5 lg:grid-cols-5">
        <div className="parchment-band rounded-xl p-5 lg:col-span-2">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-foreground">
              <Landmark className="h-4 w-4 text-gold-coin" />
              Tesoro compartido
            </h2>
            <span className="text-sm font-semibold tabular-nums text-gold-coin">
              {formatGoldEquivalent(treasuryPouch)}
            </span>
          </div>
          <div className="mt-4">
            <CoinDisplay pouch={treasuryPouch} />
          </div>
          <div className="my-4 gold-rule" />
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Riqueza total del grupo (tesoro + personajes)</span>
            <span className="font-semibold tabular-nums text-foreground">
              {formatGoldEquivalent(partyTotalPouch)}
            </span>
          </div>
        </div>

        <form
          onSubmit={(event) => {
            void handleSubmit(event);
          }}
          className="tome-panel space-y-4 rounded-xl p-5 lg:col-span-3"
        >
          <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-foreground">
            <Coins className="h-4 w-4 text-primary" />
            Registrar operación
          </h2>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="tx-target">Bolsa o tesoro</Label>
              <Select value={targetKey} onValueChange={setTargetKey}>
                <SelectTrigger id="tx-target">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={SHARED_TREASURY_KEY}>Tesoro compartido del grupo</SelectItem>
                  {manageableCharacters.map((character) => (
                    <SelectItem key={character.id} value={character.id}>
                      {character.name} ({character.player_name})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tx-kind">Tipo de operación</Label>
              <Select
                value={txType}
                onValueChange={(value) => {
                  if (isTransactionKind(value)) {
                    setTxType(value);
                  }
                }}
              >
                <SelectTrigger id="tx-kind">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TRANSACTION_KINDS.map((kind) => (
                    <SelectItem key={kind.value} value={kind.value}>
                      {kind.label} ({kind.direction === "in" ? "+" : "−"})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="tx-desc">Descripción</Label>
            <Input
              id="tx-desc"
              required
              value={description}
              onChange={(event) => {
                setDescription(event.target.value);
              }}
              placeholder="Ej. Recompensa del contrato, posada, pociones de curación..."
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="tx-gold">Oro (PO)</Label>
              <Input
                id="tx-gold"
                type="number"
                min={0}
                value={gold}
                onChange={(event) => {
                  setGold(event.target.value);
                }}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tx-silver">Plata (PP)</Label>
              <Input
                id="tx-silver"
                type="number"
                min={0}
                value={silver}
                onChange={(event) => {
                  setSilver(event.target.value);
                }}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tx-copper">Cobre (PC)</Label>
              <Input
                id="tx-copper"
                type="number"
                min={0}
                value={copper}
                onChange={(event) => {
                  setCopper(event.target.value);
                }}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="text-xs text-muted-foreground">
              {deltaPouch.gold === 0 && deltaPouch.silver === 0 && deltaPouch.copper === 0 ? (
                <span>Introduce un importe para previsualizar el nuevo saldo.</span>
              ) : nextBalancePreview === null ? (
                <span className="text-destructive">
                  Fondos insuficientes en {selectedCharacter === null ? "el tesoro compartido" : selectedCharacter.name}.
                </span>
              ) : (
                <span>
                  Saldo resultante: {nextBalancePreview.gold} PO · {nextBalancePreview.silver} PP ·{" "}
                  {nextBalancePreview.copper} PC
                </span>
              )}
            </div>
            <Button variant="gold" type="submit" disabled={submitting}>
              {submitting ? "Registrando..." : "Registrar movimiento"}
            </Button>
          </div>
        </form>
      </section>

      {characters.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-lg font-semibold text-foreground">
            Dinero individual de los personajes
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {characters.map((character) => (
              <div key={character.id} className="tome-panel rounded-xl p-4">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-display text-base font-semibold text-foreground">
                      {character.name}
                    </p>
                    <p className="text-xs text-muted-foreground">{character.player_name}</p>
                  </div>
                  <span className="text-xs font-semibold tabular-nums text-gold-coin">
                    {formatGoldEquivalent({
                      gold: character.gold,
                      silver: character.silver,
                      copper: character.copper,
                    })}
                  </span>
                </div>
                <CoinDisplay
                  pouch={{
                    gold: character.gold,
                    silver: character.silver,
                    copper: character.copper,
                  }}
                  compact
                />
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="tome-panel rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-foreground">
            <History className="h-4 w-4 text-primary" />
            Historial de transacciones
          </h2>
          <Select value={historyFilter} onValueChange={setHistoryFilter}>
            <SelectTrigger className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas las operaciones</SelectItem>
              {TRANSACTION_KINDS.map((kind) => (
                <SelectItem key={kind.value} value={kind.value}>
                  {kind.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="my-3 gold-rule" />

        {filteredTransactions.length === 0 ? (
          <p className="py-6 text-sm text-muted-foreground">
            Aún no hay transacciones registradas.
          </p>
        ) : (
          <ul className="space-y-2.5">
            {filteredTransactions.map((tx) => {
              const incoming = isIncomingTransaction(tx.transaction_type);
              return (
                <li
                  key={tx.id}
                  className="flex flex-col gap-2 rounded-lg border border-border/60 bg-background/40 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={incoming ? "questDone" : "crimson"} className="gap-1">
                        {incoming ? (
                          <ArrowDownLeft className="h-3 w-3" />
                        ) : (
                          <ArrowUpRight className="h-3 w-3" />
                        )}
                        {getTransactionLabel(tx.transaction_type)}
                      </Badge>
                      <span className="text-sm font-medium text-foreground">{tx.description}</span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {getTargetLabel(tx.character_id)} · {formatDateTime(tx.created_at)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2 text-sm font-semibold tabular-nums">
                    <span className={incoming ? "text-emerald-quest" : "text-destructive"}>
                      {incoming ? "+" : "−"}
                    </span>
                    <CoinDisplay
                      pouch={{ gold: tx.gold, silver: tx.silver, copper: tx.copper }}
                      compact
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}