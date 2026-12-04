import { createContext, useContext } from "react";

import type { CampaignRecord } from "@/lib/campaign-queries";

export interface ActiveCampaignContext {
  campaign: CampaignRecord;
  userId: string;
  email: string;
  isAdmin: boolean;
}

export const CampaignContext = createContext<ActiveCampaignContext | null>(null);

export function useCampaignContext(): ActiveCampaignContext {
  const ctx = useContext(CampaignContext);
  if (ctx === null) {
    throw new Error("useCampaignContext debe usarse dentro de una ruta autenticada de campaña.");
  }
  return ctx;
}