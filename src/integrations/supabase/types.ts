export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      campaign_activity: {
        Row: {
          action_type: string
          actor_id: string | null
          actor_label: string
          campaign_id: string
          created_at: string
          id: string
          summary: string
        }
        ComputedFields: never
        Insert: {
          action_type: string
          actor_id?: string | null
          actor_label: string
          campaign_id: string
          created_at?: string
          id?: string
          summary: string
        }
        Update: {
          action_type?: string
          actor_id?: string | null
          actor_label?: string
          campaign_id?: string
          created_at?: string
          id?: string
          summary?: string
        }
        Relationships: [
          {
            foreignKeyName: "campaign_activity_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_invitations: {
        Row: {
          campaign_id: string
          code: string
          created_at: string
          created_by: string | null
          expires_at: string | null
          id: string
          invited_email: string | null
          revoked: boolean
          role: Database["public"]["Enums"]["app_role"]
          used_at: string | null
          used_by: string | null
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          code: string
          created_at?: string
          created_by?: string | null
          expires_at?: string | null
          id?: string
          invited_email?: string | null
          revoked?: boolean
          role?: Database["public"]["Enums"]["app_role"]
          used_at?: string | null
          used_by?: string | null
        }
        Update: {
          campaign_id?: string
          code?: string
          created_at?: string
          created_by?: string | null
          expires_at?: string | null
          id?: string
          invited_email?: string | null
          revoked?: boolean
          role?: Database["public"]["Enums"]["app_role"]
          used_at?: string | null
          used_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "campaign_invitations_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_lore: {
        Row: {
          campaign_id: string
          created_at: string
          created_by: string | null
          description: string
          entry_type: string
          id: string
          name: string
          subtitle: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          created_at?: string
          created_by?: string | null
          description?: string
          entry_type: string
          id?: string
          name: string
          subtitle?: string
          updated_at?: string
        }
        Update: {
          campaign_id?: string
          created_at?: string
          created_by?: string | null
          description?: string
          entry_type?: string
          id?: string
          name?: string
          subtitle?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "campaign_lore_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_members: {
        Row: {
          campaign_id: string
          id: string
          joined_at: string
          member_email: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          id?: string
          joined_at?: string
          member_email?: string
          user_id: string
        }
        Update: {
          campaign_id?: string
          id?: string
          joined_at?: string
          member_email?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "campaign_members_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_quests: {
        Row: {
          campaign_id: string
          created_at: string
          created_by: string | null
          description: string
          id: string
          reward: string
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          created_at?: string
          created_by?: string | null
          description?: string
          id?: string
          reward?: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          campaign_id?: string
          created_at?: string
          created_by?: string | null
          description?: string
          id?: string
          reward?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "campaign_quests_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_sessions: {
        Row: {
          campaign_id: string
          created_at: string
          created_by: string | null
          id: string
          session_date: string
          session_number: number
          summary: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          session_date?: string
          session_number: number
          summary?: string
          title: string
          updated_at?: string
        }
        Update: {
          campaign_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          session_date?: string
          session_number?: number
          summary?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "campaign_sessions_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      campaigns: {
        Row: {
          created_at: string
          description: string
          id: string
          name: string
          treasury_copper: number
          treasury_gold: number
          treasury_silver: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string
          id?: string
          name: string
          treasury_copper?: number
          treasury_gold?: number
          treasury_silver?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          name?: string
          treasury_copper?: number
          treasury_gold?: number
          treasury_silver?: number
          updated_at?: string
        }
        Relationships: []
      }
      characters: {
        Row: {
          campaign_id: string
          character_class: string
          character_sheet: NonNullable<Json>
          copper: number
          created_at: string
          description: string
          gold: number
          id: string
          level: number
          name: string
          player_name: string
          portrait_path: string | null
          race: string
          silver: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          character_class: string
          character_sheet?: NonNullable<Json>
          copper?: number
          created_at?: string
          description?: string
          gold?: number
          id?: string
          level?: number
          name: string
          player_name: string
          portrait_path?: string | null
          race: string
          silver?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          campaign_id?: string
          character_class?: string
          character_sheet?: NonNullable<Json>
          copper?: number
          created_at?: string
          description?: string
          gold?: number
          id?: string
          level?: number
          name?: string
          player_name?: string
          portrait_path?: string | null
          race?: string
          silver?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "characters_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      economy_transactions: {
        Row: {
          campaign_id: string
          character_id: string | null
          copper: number
          created_at: string
          created_by: string | null
          description: string
          gold: number
          id: string
          silver: number
          transaction_type: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          character_id?: string | null
          copper?: number
          created_at?: string
          created_by?: string | null
          description: string
          gold?: number
          id?: string
          silver?: number
          transaction_type: string
        }
        Update: {
          campaign_id?: string
          character_id?: string | null
          copper?: number
          created_at?: string
          created_by?: string | null
          description?: string
          gold?: number
          id?: string
          silver?: number
          transaction_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "economy_transactions_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "economy_transactions_character_id_fkey"
            columns: ["character_id"]
            isOneToOne: false
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory_items: {
        Row: {
          campaign_id: string
          category: string
          character_id: string | null
          created_at: string
          description: string
          id: string
          name: string
          quantity: number
          updated_at: string
          updated_by: string | null
          value_gold: number
          weight: number
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          category: string
          character_id?: string | null
          created_at?: string
          description?: string
          id?: string
          name: string
          quantity?: number
          updated_at?: string
          updated_by?: string | null
          value_gold?: number
          weight?: number
        }
        Update: {
          campaign_id?: string
          category?: string
          character_id?: string | null
          created_at?: string
          description?: string
          id?: string
          name?: string
          quantity?: number
          updated_at?: string
          updated_by?: string | null
          value_gold?: number
          weight?: number
        }
        Relationships: [
          {
            foreignKeyName: "inventory_items_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_items_character_id_fkey"
            columns: ["character_id"]
            isOneToOne: false
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_campaign_invitation: { Args: { _code: string }; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      record_campaign_transaction: {
        Args: {
          _campaign_id: string
          _character_id?: string
          _copper: number
          _description: string
          _gold: number
          _silver: number
          _transaction_type: string
        }
        Returns: string
      }
      record_economy_transaction:
        | {
            Args: {
              _campaign_id: string
              _character_id: string
              _copper: number
              _description: string
              _gold: number
              _silver: number
              _transaction_type: string
            }
            Returns: string
          }
        | {
            Args: {
              _campaign_id: string
              _character_id?: string
              _copper: number
              _description: string
              _gold: number
              _silver: number
              _transaction_type: string
            }
            Returns: string
          }
      transfer_campaign_item: {
        Args: {
          _item_id: string
          _quantity: number
          _target_character_id?: string
        }
        Returns: undefined
      }
      transfer_inventory_item:
        | {
            Args: {
              _item_id: string
              _quantity: number
              _target_character_id?: string
            }
            Returns: undefined
          }
        | {
            Args: {
              _item_id: string
              _quantity: number
              _target_character_id: string
            }
            Returns: undefined
          }
      user_campaign_ids: { Args: Record<PropertyKey, never>; Returns: string[] }
    }
    Enums: {
      app_role: "admin" | "user"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "user"],
    },
  },
} as const
