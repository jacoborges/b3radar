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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      app_settings: {
        Row: {
          created_at: string
          key: string
          updated_at: string
          value: string
          version: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          key: string
          updated_at?: string
          value?: string
          version?: number
        }
        Update: {
          created_at?: string
          key?: string
          updated_at?: string
          value?: string
          version?: number
        }
        Relationships: []
      }
      b3_daily_quotes: {
        Row: {
          close: number
          date: string
          high: number | null
          imported_at: string
          isin: string | null
          low: number | null
          open: number | null
          source_url: string
          ticker: string
          trades: number | null
          volume: number | null
        }
        ComputedFields: never
        Insert: {
          close: number
          date: string
          high?: number | null
          imported_at?: string
          isin?: string | null
          low?: number | null
          open?: number | null
          source_url: string
          ticker: string
          trades?: number | null
          volume?: number | null
        }
        Update: {
          close?: number
          date?: string
          high?: number | null
          imported_at?: string
          isin?: string | null
          low?: number | null
          open?: number | null
          source_url?: string
          ticker?: string
          trades?: number | null
          volume?: number | null
        }
        Relationships: []
      }
      brokers: {
        Row: {
          created_at: string
          id: string
          name: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          user_id?: string
        }
        Relationships: []
      }
      cvm_accounts: {
        Row: {
          account: string
          cnpj: string
          description: string
          imported_at: string
          period_end: string
          period_start: string
          report: string
          source_url: string
          statement: string
          value: number
          version: number
        }
        ComputedFields: never
        Insert: {
          account: string
          cnpj: string
          description: string
          imported_at?: string
          period_end: string
          period_start: string
          report: string
          source_url: string
          statement: string
          value: number
          version: number
        }
        Update: {
          account?: string
          cnpj?: string
          description?: string
          imported_at?: string
          period_end?: string
          period_start?: string
          report?: string
          source_url?: string
          statement?: string
          value?: number
          version?: number
        }
        Relationships: []
      }
      cvm_issuers: {
        Row: {
          cnpj: string
          cvm_code: string
          name: string
          source_url: string
          ticker: string
          verified_at: string
        }
        ComputedFields: never
        Insert: {
          cnpj: string
          cvm_code: string
          name: string
          source_url: string
          ticker: string
          verified_at?: string
        }
        Update: {
          cnpj?: string
          cvm_code?: string
          name?: string
          source_url?: string
          ticker?: string
          verified_at?: string
        }
        Relationships: []
      }
      dividend_cache: {
        Row: {
          error: string | null
          eventos_cash: NonNullable<Json>
          fetched_at: string
          fonte: string | null
          historico: NonNullable<Json>
          historico_completo: NonNullable<Json>
          provisionados: NonNullable<Json>
          ticker: string
          trading_name: string | null
        }
        ComputedFields: never
        Insert: {
          error?: string | null
          eventos_cash?: NonNullable<Json>
          fetched_at?: string
          fonte?: string | null
          historico?: NonNullable<Json>
          historico_completo?: NonNullable<Json>
          provisionados?: NonNullable<Json>
          ticker: string
          trading_name?: string | null
        }
        Update: {
          error?: string | null
          eventos_cash?: NonNullable<Json>
          fetched_at?: string
          fonte?: string | null
          historico?: NonNullable<Json>
          historico_completo?: NonNullable<Json>
          provisionados?: NonNullable<Json>
          ticker?: string
          trading_name?: string | null
        }
        Relationships: []
      }
      macro_observations: {
        Row: {
          date: string
          series_code: string
          value: number
        }
        ComputedFields: never
        Insert: {
          date: string
          series_code: string
          value: number
        }
        Update: {
          date?: string
          series_code?: string
          value?: number
        }
        Relationships: [
          {
            foreignKeyName: "macro_observations_series_code_fkey"
            columns: ["series_code"]
            isOneToOne: false
            referencedRelation: "macro_series"
            referencedColumns: ["code"]
          },
        ]
      }
      macro_series: {
        Row: {
          category: string
          code: string
          description: string
          frequency: string
          last_date: string | null
          last_value: number | null
          name: string
          sort_order: number
          source: string
          source_id: string
          unit: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string
          code: string
          description?: string
          frequency?: string
          last_date?: string | null
          last_value?: number | null
          name: string
          sort_order?: number
          source: string
          source_id: string
          unit?: string
          updated_at?: string | null
        }
        Update: {
          category?: string
          code?: string
          description?: string
          frequency?: string
          last_date?: string | null
          last_value?: number | null
          name?: string
          sort_order?: number
          source?: string
          source_id?: string
          unit?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      market_cache: {
        Row: {
          fetched_at: string
          kind: string
          payload: NonNullable<Json>
          ticker: string
        }
        ComputedFields: never
        Insert: {
          fetched_at?: string
          kind: string
          payload: NonNullable<Json>
          ticker: string
        }
        Update: {
          fetched_at?: string
          kind?: string
          payload?: NonNullable<Json>
          ticker?: string
        }
        Relationships: []
      }
      market_imports: {
        Row: {
          error: string | null
          row_count: number
          scope: string
          source: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          error?: string | null
          row_count?: number
          scope: string
          source: string
          status?: string
          updated_at?: string
        }
        Update: {
          error?: string | null
          row_count?: number
          scope?: string
          source?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      open_orders: {
        Row: {
          created_at: string
          filled_at: string | null
          id: string
          portfolio_id: string
          price: number
          quantity: number
          ticker: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          filled_at?: string | null
          id?: string
          portfolio_id: string
          price: number
          quantity: number
          ticker: string
          user_id?: string
        }
        Update: {
          created_at?: string
          filled_at?: string | null
          id?: string
          portfolio_id?: string
          price?: number
          quantity?: number
          ticker?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "open_orders_portfolio_id_fkey"
            columns: ["portfolio_id"]
            isOneToOne: false
            referencedRelation: "portfolios"
            referencedColumns: ["id"]
          },
        ]
      }
      portfolio_lots: {
        Row: {
          bought_at: string
          created_at: string
          id: string
          portfolio_id: string
          price: number
          quantity: number
          ticker: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bought_at?: string
          created_at?: string
          id?: string
          portfolio_id: string
          price: number
          quantity: number
          ticker: string
          updated_at?: string
        }
        Update: {
          bought_at?: string
          created_at?: string
          id?: string
          portfolio_id?: string
          price?: number
          quantity?: number
          ticker?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "portfolio_lots_portfolio_id_fkey"
            columns: ["portfolio_id"]
            isOneToOne: false
            referencedRelation: "portfolios"
            referencedColumns: ["id"]
          },
        ]
      }
      portfolio_sales: {
        Row: {
          created_at: string
          id: string
          portfolio_id: string
          price: number
          quantity: number
          sold_at: string
          ticker: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          portfolio_id: string
          price: number
          quantity: number
          sold_at?: string
          ticker: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          portfolio_id?: string
          price?: number
          quantity?: number
          sold_at?: string
          ticker?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "portfolio_sales_portfolio_id_fkey"
            columns: ["portfolio_id"]
            isOneToOne: false
            referencedRelation: "portfolios"
            referencedColumns: ["id"]
          },
        ]
      }
      portfolios: {
        Row: {
          broker_id: string | null
          created_at: string
          id: string
          name: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          broker_id?: string | null
          created_at?: string
          id?: string
          name: string
          updated_at?: string
          user_id: string
        }
        Update: {
          broker_id?: string | null
          created_at?: string
          id?: string
          name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "portfolios_broker_owner_fkey"
            columns: ["broker_id", "user_id"]
            isOneToOne: false
            referencedRelation: "brokers"
            referencedColumns: ["id", "user_id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          email: string
          id: string
          suspended: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id: string
          suspended?: boolean
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          suspended?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      sim_portfolio_lots: {
        Row: {
          bought_at: string
          created_at: string
          id: string
          portfolio_id: string
          price: number
          quantity: number
          ticker: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bought_at?: string
          created_at?: string
          id?: string
          portfolio_id: string
          price: number
          quantity: number
          ticker: string
          updated_at?: string
        }
        Update: {
          bought_at?: string
          created_at?: string
          id?: string
          portfolio_id?: string
          price?: number
          quantity?: number
          ticker?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sim_portfolio_lots_portfolio_id_fkey"
            columns: ["portfolio_id"]
            isOneToOne: false
            referencedRelation: "sim_portfolios"
            referencedColumns: ["id"]
          },
        ]
      }
      sim_portfolios: {
        Row: {
          created_at: string
          id: string
          name: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      stock_group_items: {
        Row: {
          created_at: string
          group_id: string
          id: string
          ticker: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          group_id: string
          id?: string
          ticker: string
        }
        Update: {
          created_at?: string
          group_id?: string
          id?: string
          ticker?: string
        }
        Relationships: [
          {
            foreignKeyName: "stock_group_items_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "stock_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      stock_groups: {
        Row: {
          color: string
          created_at: string
          id: string
          name: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          color?: string
          created_at?: string
          id?: string
          name: string
          updated_at?: string
          user_id: string
        }
        Update: {
          color?: string
          created_at?: string
          id?: string
          name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_access_sessions: {
        Row: {
          client_session_id: string
          created_at: string
          id: string
          last_seen_at: string
          signed_in_at: string
          signed_out_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          client_session_id: string
          created_at?: string
          id?: string
          last_seen_at?: string
          signed_in_at?: string
          signed_out_at?: string | null
          user_id: string
        }
        Update: {
          client_session_id?: string
          created_at?: string
          id?: string
          last_seen_at?: string
          signed_in_at?: string
          signed_out_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_access_sessions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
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
      user_settings: {
        Row: {
          bolsai_key: string | null
          brapi_token: string | null
          created_at: string
          data_mode: string
          hgbrasil_key: string | null
          monthly_sales_limit: number
          partnr_key: string | null
          public_data_enabled: boolean
          sector_presets: NonNullable<Json>
          selected_sectors: Json | null
          stock_columns: Json | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          bolsai_key?: string | null
          brapi_token?: string | null
          created_at?: string
          data_mode?: string
          hgbrasil_key?: string | null
          monthly_sales_limit?: number
          partnr_key?: string | null
          public_data_enabled?: boolean
          sector_presets?: NonNullable<Json>
          selected_sectors?: Json | null
          stock_columns?: Json | null
          updated_at?: string
          user_id: string
        }
        Update: {
          bolsai_key?: string | null
          brapi_token?: string | null
          created_at?: string
          data_mode?: string
          hgbrasil_key?: string | null
          monthly_sales_limit?: number
          partnr_key?: string | null
          public_data_enabled?: boolean
          sector_presets?: NonNullable<Json>
          selected_sectors?: Json | null
          stock_columns?: Json | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      latest_b3_quotes: {
        Args: { tickers: string[] }
        Returns: {
          close: number
          date: string
          previous_close: number
          ticker: string
          volume: number
        }[]
      }
      latest_cvm_list_metrics: {
        Args: { tickers: string[] }
        Returns: {
          divida_patrimonio: number
          liquidez_corrente: number
          margem_ebit: number
          margem_liquida: number
          period_end: string
          roe: number
          ticker: string
        }[]
      }
      record_portfolio_sale: {
        Args: {
          _expected_lots: Json
          _expected_sales: Json
          _portfolio_id: string
          _price: number
          _quantity: number
          _sold_at: string
          _ticker: string
        }
        Returns: string
      }
    }
    Enums: {
      app_role: "admin" | "gestor" | "usuario"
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
      app_role: ["admin", "gestor", "usuario"],
    },
  },
} as const
