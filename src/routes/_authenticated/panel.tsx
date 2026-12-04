import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import {
  ArrowRight,
  Backpack,
  BookOpen,
  Coins,
  History,
  Scale,
  Settings,
  Users,
} from "lucide-react";
import type { ReactElement } from "react";

import { useCampaignContext } from "@/components/campaign-context";
import { CoinDisplay } from "@/components/coin-display";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  campaignActivityQueryOptions,
  campaignCharactersQueryOptions,
  campaignInventoryQueryOptions,
  campaignMembersQueryOptions,
} from "@/lib/campaign-queries";
import {
  INVENTORY_CATEGORIES,
  formatDateTime,
  formatGoldEquivalent,
  sumPouches,
} from "@/lib/dnd";

export const Route = createFileRoute("/_authenticated/panel")({
  head: () => ({
    meta: [
      { title: "Panel principal — Caminantes del horizonte" },
      {
        name: "description",
        content: "Resumen de campaña, jugadores, oro del grupo, inventario y actividad reciente.",
      },
      { property: "og:title", content: "Panel principal — Caminantes del horizonte" },
      {
        property: "og:description",
        content: "Resumen de campaña, jugadores, oro del grupo, inventario y actividad reciente.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: DashboardPage,
});

function DashboardPage(): ReactElement {
  const { campaign, isAdmin } = useCampaignContext();

  const membersQuery = useQuery(campaignMembersQueryOptions(campaign.id));
  const charactersQuery = useQuery(campaignCharactersQueryOptions(campaign.id));
  const inventoryQuery = useQuery(campaignInventoryQueryOptions(campaign.id));
  const activityQuery = useQuery(campaignActivityQueryOptions(campaign.id));

  const members = membersQuery.data ?? [];
  const characters = charactersQuery.data ?? [];
  const items = inventoryQuery.data ?? [];
  const activities = activityQuery.data ?? [];

  const treasuryPouch = {
    gold: campaign.treasury_gold,
    silver: campaign.treasury_silver,
    copper: campaign.treasury_copper,
  };
  const totalPartyPouch = sumPouches([
    treasuryPouch,
    ...characters.map((character) => ({
      gold: character.gold,
      silver: character.silver,
      copper: character.copper,
    })),
  ]);

  const sharedItemsCount = items
    .filter((item) => item.character_id === null)
    .reduce((acc, item) => acc + item.quantity, 0);
  const totalItemsQuantity = items.reduce((acc, item) => acc + item.quantity, 0);
  const totalWeight = items.reduce((acc, item) => acc + item.weight * item.quantity, 0);
  const totalInventoryValue = items.reduce(
    (acc, item) => acc + item.value_gold * item.quantity,
    0,
  );

  const categorySummary = INVENTORY_CATEGORIES.map((category) => {
    const count = items
      .filter((item) => item.category === category.value)
      .reduce((acc, item) => acc + item.quantity, 0);
    return { value: category.value, label: category.label, count };
  }).filter((entry) => entry.count > 0);

  return (
    <div className="space-y-8">
      <section className="parchment-band rounded-xl p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl space-y-2">
            <p className="font-display text-xs uppercase tracking-[0.24em] text-primary">
              Crónica activa
            </p>
            <h1 className="font-display text-3xl font-bold text-foreground sm:text-4xl">
              {campaign.name}
            </h1>
            <p className="font-lore text-base leading-relaxed text-muted-foreground sm:text-lg">
              {campaign.description === ""
                ? "Sin descripción todavía. El Dungeon Master puede redactar aquí la premisa de la campaña."
                : campaign.description}
            </p>
          </div>
          {isAdmin && (
            <Button variant="outline" size="sm" asChild>
              <Link to="/campana">
                <Settings className="h-4 w-4 text-primary" />
                Gestionar campaña
              </Link>
            </Button>
          )}
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="tome-panel rounded-xl p-5">
          <div className="flex items-center justify-between text-xs uppercase tracking-wider text-muted-foreground">
            <span>Jugadores y héroes</span>
            <Users className="h-4 w-4 text-primary" />
          </div>
          <p className="mt-3 font-display text-3xl font-bold tabular-nums text-foreground">
            {members.length}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {characters.length} {characters.length === 1 ? "personaje activo" : "personajes activos"}
          </p>
        </div>

        <div className="tome-panel rounded-xl p-5">
          <div className="flex items-center justify-between text-xs uppercase tracking-wider text-muted-foreground">
            <span>Oro total del grupo</span>
            <Coins className="h-4 w-4 text-gold-coin" />
          </div>
          <p className="mt-3 font-display text-3xl font-bold tabular-nums text-gold-coin">
            {formatGoldEquivalent(totalPartyPouch)}
          </p>
          <div className="mt-2">
            <CoinDisplay pouch={totalPartyPouch} compact />
          </div>
        </div>

        <div className="tome-panel rounded-xl p-5">
          <div className="flex items-center justify-between text-xs uppercase tracking-wider text-muted-foreground">
            <span>Objetos registrados</span>
            <Backpack className="h-4 w-4 text-primary" />
          </div>
          <p className="mt-3 font-display text-3xl font-bold tabular-nums text-foreground">
            {totalItemsQuantity}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {sharedItemsCount} en el inventario compartido
          </p>
        </div>

        <div className="tome-panel rounded-xl p-5">
          <div className="flex items-center justify-between text-xs uppercase tracking-wider text-muted-foreground">
            <span>Peso y valor</span>
            <Scale className="h-4 w-4 text-primary" />
          </div>
          <p className="mt-3 font-display text-3xl font-bold tabular-nums text-foreground">
            {totalInventoryValue.toLocaleString("es-ES", { maximumFractionDigits: 1 })} PO
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Carga total: {totalWeight.toLocaleString("es-ES", { maximumFractionDigits: 1 })} lb
          </p>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-5">
        <div className="tome-panel rounded-xl p-5 lg:col-span-2">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-semibold text-foreground">
              Resumen del inventario
            </h2>
            <Button variant="ghost" size="sm" asChild>
              <Link to="/inventario">
                Ver todo
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
          <div className="my-3 gold-rule" />

          {categorySummary.length === 0 ? (
            <p className="py-6 text-sm text-muted-foreground">
              Aún no hay objetos en el inventario del grupo ni de los personajes.
            </p>
          ) : (
            <ul className="space-y-2.5">
              {categorySummary.map((entry) => (
                <li
                  key={entry.value}
                  className="flex items-center justify-between rounded-md border border-border/60 bg-background/40 px-3 py-2 text-sm"
                >
                  <span className="text-foreground">{entry.label}</span>
                  <Badge variant="secondary" className="tabular-nums">
                    {entry.count}
                  </Badge>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-5 grid grid-cols-2 gap-2">
            <Button variant="outline" size="sm" asChild>
              <Link to="/economia">
                <Coins className="h-3.5 w-3.5 text-gold-coin" />
                Tesoro y monedas
              </Link>
            </Button>
            <Button variant="outline" size="sm" asChild>
              <Link to="/diario">
                <BookOpen className="h-3.5 w-3.5 text-primary" />
                Diario de sesiones
              </Link>
            </Button>
          </div>
        </div>

        <div className="tome-panel rounded-xl p-5 lg:col-span-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-foreground">
              <History className="h-4 w-4 text-primary" />
              Últimos movimientos
            </h2>
            <span className="text-xs text-muted-foreground">Sincronizado en vivo</span>
          </div>
          <div className="my-3 gold-rule" />

          {activities.length === 0 ? (
            <p className="py-6 text-sm text-muted-foreground">
              Todavía no se han registrado movimientos. Cuando crees personajes, añadas equipo o
              registres operaciones aparecerán aquí.
            </p>
          ) : (
            <ul className="space-y-3">
              {activities.slice(0, 12).map((entry) => (
                <li
                  key={entry.id}
                  className="flex flex-col gap-1 rounded-md border border-border/60 bg-background/35 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="text-sm text-foreground">{entry.summary}</p>
                    <p className="text-xs text-muted-foreground">{entry.actor_label}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Badge variant="outline" className="capitalize">
                      {entry.action_type}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {formatDateTime(entry.created_at)}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}