import { queryOptions, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";

import type { Tables } from "@/integrations/supabase/types";
import { supabase } from "@/integrations/supabase/client";

export interface CampaignQuerySpec<T> {
  queryKey: ReadonlyArray<string>;
  queryFn: () => Promise<T>;
}

export type CampaignRecord = Tables<"campaigns">;
export type CampaignMemberRecord = Tables<"campaign_members">;
export type CampaignInvitationRecord = Tables<"campaign_invitations">;
export type CharacterRecord = Tables<"characters">;
export type InventoryItemRecord = Tables<"inventory_items">;
export type EconomyTransactionRecord = Tables<"economy_transactions">;
export type SessionRecord = Tables<"campaign_sessions">;
export type QuestRecord = Tables<"campaign_quests">;
export type LoreRecord = Tables<"campaign_lore">;
export type ActivityRecord = Tables<"campaign_activity">;

export interface UserAccessState {
  userId: string;
  email: string;
  isAdmin: boolean;
  campaign: CampaignRecord | null;
}

export const campaignAccessQueryOptions = queryOptions({
  queryKey: ["campaign-access"],
  queryFn: async (): Promise<UserAccessState | null> => {
    const { data: userResult, error: userError } = await supabase.auth.getUser();
    if (userError !== null || userResult.user === null) {
      return null;
    }
    const user = userResult.user;
    const [roleResult, campaignsResult] = await Promise.all([
      supabase.rpc("has_role", { _user_id: user.id, _role: "admin" }),
      supabase.from("campaigns").select("*").order("created_at", { ascending: true }).limit(1),
    ]);

    const isAdmin = roleResult.error === null && roleResult.data;
    const campaign =
      campaignsResult.error === null && campaignsResult.data.length > 0
        ? (campaignsResult.data[0] ?? null)
        : null;

    return {
      userId: user.id,
      email: user.email ?? "",
      isAdmin,
      campaign,
    };
  },
});

export function campaignMembersQueryOptions(
  campaignId: string,
): CampaignQuerySpec<Array<CampaignMemberRecord>> {
  return {
    queryKey: ["campaign", campaignId, "members"],
    queryFn: async (): Promise<Array<CampaignMemberRecord>> => {
      const { data, error } = await supabase
        .from("campaign_members")
        .select("*")
        .eq("campaign_id", campaignId)
        .order("joined_at", { ascending: true })
        .limit(100);
      if (error !== null) {
        throw new Error(error.message);
      }
      return data;
    },
  };
}

export function campaignCharactersQueryOptions(
  campaignId: string,
): CampaignQuerySpec<Array<CharacterRecord>> {
  return {
    queryKey: ["campaign", campaignId, "characters"],
    queryFn: async (): Promise<Array<CharacterRecord>> => {
      const { data, error } = await supabase
        .from("characters")
        .select("*")
        .eq("campaign_id", campaignId)
        .order("name", { ascending: true })
        .limit(100);
      if (error !== null) {
        throw new Error(error.message);
      }
      return data;
    },
  };
}

export function campaignInventoryQueryOptions(
  campaignId: string,
): CampaignQuerySpec<Array<InventoryItemRecord>> {
  return {
    queryKey: ["campaign", campaignId, "inventory"],
    queryFn: async (): Promise<Array<InventoryItemRecord>> => {
      const { data, error } = await supabase
        .from("inventory_items")
        .select("*")
        .eq("campaign_id", campaignId)
        .order("name", { ascending: true })
        .limit(500);
      if (error !== null) {
        throw new Error(error.message);
      }
      return data;
    },
  };
}

export function campaignTransactionsQueryOptions(
  campaignId: string,
): CampaignQuerySpec<Array<EconomyTransactionRecord>> {
  return {
    queryKey: ["campaign", campaignId, "transactions"],
    queryFn: async (): Promise<Array<EconomyTransactionRecord>> => {
      const { data, error } = await supabase
        .from("economy_transactions")
        .select("*")
        .eq("campaign_id", campaignId)
        .order("created_at", { ascending: false })
        .limit(200);
      if (error !== null) {
        throw new Error(error.message);
      }
      return data;
    },
  };
}

export function campaignSessionsQueryOptions(
  campaignId: string,
): CampaignQuerySpec<Array<SessionRecord>> {
  return {
    queryKey: ["campaign", campaignId, "sessions"],
    queryFn: async (): Promise<Array<SessionRecord>> => {
      const { data, error } = await supabase
        .from("campaign_sessions")
        .select("*")
        .eq("campaign_id", campaignId)
        .order("session_number", { ascending: false })
        .limit(200);
      if (error !== null) {
        throw new Error(error.message);
      }
      return data;
    },
  };
}

export function campaignQuestsQueryOptions(
  campaignId: string,
): CampaignQuerySpec<Array<QuestRecord>> {
  return {
    queryKey: ["campaign", campaignId, "quests"],
    queryFn: async (): Promise<Array<QuestRecord>> => {
      const { data, error } = await supabase
        .from("campaign_quests")
        .select("*")
        .eq("campaign_id", campaignId)
        .order("created_at", { ascending: false })
        .limit(200);
      if (error !== null) {
        throw new Error(error.message);
      }
      return data;
    },
  };
}

export function campaignLoreQueryOptions(
  campaignId: string,
): CampaignQuerySpec<Array<LoreRecord>> {
  return {
    queryKey: ["campaign", campaignId, "lore"],
    queryFn: async (): Promise<Array<LoreRecord>> => {
      const { data, error } = await supabase
        .from("campaign_lore")
        .select("*")
        .eq("campaign_id", campaignId)
        .order("name", { ascending: true })
        .limit(300);
      if (error !== null) {
        throw new Error(error.message);
      }
      return data;
    },
  };
}

export function campaignActivityQueryOptions(
  campaignId: string,
): CampaignQuerySpec<Array<ActivityRecord>> {
  return {
    queryKey: ["campaign", campaignId, "activity"],
    queryFn: async (): Promise<Array<ActivityRecord>> => {
      const { data, error } = await supabase
        .from("campaign_activity")
        .select("*")
        .eq("campaign_id", campaignId)
        .order("created_at", { ascending: false })
        .limit(40);
      if (error !== null) {
        throw new Error(error.message);
      }
      return data;
    },
  };
}

export function campaignInvitationsQueryOptions(
  campaignId: string,
): CampaignQuerySpec<Array<CampaignInvitationRecord>> {
  return {
    queryKey: ["campaign", campaignId, "invitations"],
    queryFn: async (): Promise<Array<CampaignInvitationRecord>> => {
      const { data, error } = await supabase
        .from("campaign_invitations")
        .select("*")
        .eq("campaign_id", campaignId)
        .order("created_at", { ascending: false })
        .limit(100);
      if (error !== null) {
        throw new Error(error.message);
      }
      return data;
    },
  };
}

export async function logCampaignActivity(input: {
  campaignId: string;
  actorId: string;
  actorLabel: string;
  actionType: "personaje" | "inventario" | "economia" | "diario" | "campana";
  summary: string;
}): Promise<void> {
  await supabase.from("campaign_activity").insert({
    campaign_id: input.campaignId,
    actor_id: input.actorId,
    actor_label: input.actorLabel === "" ? "Aventurero" : input.actorLabel,
    action_type: input.actionType,
    summary: input.summary,
  });
}

// Subscribe to live campaign updates across all friends' sessions with debounced query invalidation.
export function useCampaignRealtime(campaignId: string | null): void {
  const queryClient = useQueryClient();
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    const scheduleInvalidate = (): void => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      if (campaignId === null) {
        return;
      }
      timerRef.current = window.setTimeout(() => {
        void queryClient.invalidateQueries({ queryKey: ["campaign-access"] });
        void queryClient.invalidateQueries({ queryKey: ["campaign", campaignId] });
      }, 180);
    };

    const channel =
      campaignId === null
        ? null
        : supabase
            .channel(`campaign-sync-${campaignId}-${Math.random().toString(36).slice(2, 9)}`)
            .on("postgres_changes", { event: "UPDATE", schema: "public", table: "campaigns", filter: `id=eq.${campaignId}` }, scheduleInvalidate)
            .on("postgres_changes", { event: "INSERT", schema: "public", table: "characters", filter: `campaign_id=eq.${campaignId}` }, scheduleInvalidate)
            .on("postgres_changes", { event: "UPDATE", schema: "public", table: "characters", filter: `campaign_id=eq.${campaignId}` }, scheduleInvalidate)
            .on("postgres_changes", { event: "INSERT", schema: "public", table: "inventory_items", filter: `campaign_id=eq.${campaignId}` }, scheduleInvalidate)
            .on("postgres_changes", { event: "UPDATE", schema: "public", table: "inventory_items", filter: `campaign_id=eq.${campaignId}` }, scheduleInvalidate)
            .on("postgres_changes", { event: "INSERT", schema: "public", table: "economy_transactions", filter: `campaign_id=eq.${campaignId}` }, scheduleInvalidate)
            .on("postgres_changes", { event: "INSERT", schema: "public", table: "campaign_sessions", filter: `campaign_id=eq.${campaignId}` }, scheduleInvalidate)
            .on("postgres_changes", { event: "UPDATE", schema: "public", table: "campaign_sessions", filter: `campaign_id=eq.${campaignId}` }, scheduleInvalidate)
            .on("postgres_changes", { event: "INSERT", schema: "public", table: "campaign_quests", filter: `campaign_id=eq.${campaignId}` }, scheduleInvalidate)
            .on("postgres_changes", { event: "UPDATE", schema: "public", table: "campaign_quests", filter: `campaign_id=eq.${campaignId}` }, scheduleInvalidate)
            .on("postgres_changes", { event: "INSERT", schema: "public", table: "campaign_lore", filter: `campaign_id=eq.${campaignId}` }, scheduleInvalidate)
            .on("postgres_changes", { event: "UPDATE", schema: "public", table: "campaign_lore", filter: `campaign_id=eq.${campaignId}` }, scheduleInvalidate)
            .on("postgres_changes", { event: "INSERT", schema: "public", table: "campaign_activity", filter: `campaign_id=eq.${campaignId}` }, scheduleInvalidate)
            .subscribe();

    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      if (channel !== null) {
        void supabase.removeChannel(channel);
      }
    };
  }, [campaignId, queryClient]);
}