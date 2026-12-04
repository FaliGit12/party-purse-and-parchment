import type { ReactElement } from "react";

import { Badge } from "@/components/ui/badge";
import type { CoinPouch } from "@/lib/dnd";

interface CoinDisplayProps {
  pouch: CoinPouch;
  compact?: boolean;
}

export function CoinDisplay({ pouch, compact = false }: CoinDisplayProps): ReactElement {
  if (compact) {
    return (
      <div className="flex flex-wrap items-center gap-1.5 tabular-nums">
        <Badge variant="gold">{pouch.gold} PO</Badge>
        <Badge variant="silver">{pouch.silver} PP</Badge>
        <Badge variant="copper">{pouch.copper} PC</Badge>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-3 gap-2 tabular-nums">
      <div className="rounded-md border border-gold-coin/30 bg-gold-coin/10 px-3 py-2 text-center">
        <div className="text-lg font-bold text-gold-coin">{pouch.gold}</div>
        <div className="text-xs uppercase tracking-wider text-muted-foreground">Oro (PO)</div>
      </div>
      <div className="rounded-md border border-silver-coin/30 bg-silver-coin/10 px-3 py-2 text-center">
        <div className="text-lg font-bold text-silver-coin">{pouch.silver}</div>
        <div className="text-xs uppercase tracking-wider text-muted-foreground">Plata (PP)</div>
      </div>
      <div className="rounded-md border border-copper-coin/30 bg-copper-coin/10 px-3 py-2 text-center">
        <div className="text-lg font-bold text-copper-coin">{pouch.copper}</div>
        <div className="text-xs uppercase tracking-wider text-muted-foreground">Cobre (PC)</div>
      </div>
    </div>
  );
}

export function CampaignCrest({ className = "h-8 w-8" }: { className?: string }): ReactElement {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M20 3L34 11V29L20 37L6 29V11L20 3Z"
        stroke="currentColor"
        strokeWidth="1.75"
        fill="currentColor"
        fillOpacity="0.12"
      />
      <path d="M20 3V37M6 11L34 29M34 11L6 29" stroke="currentColor" strokeWidth="1" strokeOpacity="0.45" />
      <path
        d="M20 9.5L27.5 23.5H12.5L20 9.5Z"
        stroke="currentColor"
        strokeWidth="1.5"
        fill="currentColor"
        fillOpacity="0.18"
      />
      <circle cx="20" cy="20" r="2.2" fill="currentColor" />
    </svg>
  );
}