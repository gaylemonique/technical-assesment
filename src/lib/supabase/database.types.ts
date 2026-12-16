// Generated from the live schema (Supabase MCP `generate_typescript_types`).
// Regenerate after every migration; keep the helper aliases at the bottom.

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1";
  };
  public: {
    Tables: {
      clients: {
        Row: {
          contact_name: string | null;
          created_at: string;
          id: string;
          name: string;
          report_kind: Database["public"]["Enums"]["report_kind"];
          style_notes: string | null;
          tone: Database["public"]["Enums"]["report_tone"];
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          contact_name?: string | null;
          created_at?: string;
          id?: string;
          name: string;
          report_kind?: Database["public"]["Enums"]["report_kind"];
          style_notes?: string | null;
          tone?: Database["public"]["Enums"]["report_tone"];
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          contact_name?: string | null;
          created_at?: string;
          id?: string;
          name?: string;
          report_kind?: Database["public"]["Enums"]["report_kind"];
          style_notes?: string | null;
          tone?: Database["public"]["Enums"]["report_tone"];
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      projects: {
        Row: {
          archived_at: string | null;
          client_id: string;
          created_at: string;
          description: string | null;
          id: string;
          title: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          client_id: string;
          created_at?: string;
          description?: string | null;
          id?: string;
          title: string;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          archived_at?: string | null;
          client_id?: string;
          created_at?: string;
          description?: string | null;
          id?: string;
          title?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "projects_client_id_fkey";
            columns: ["client_id"];
            isOneToOne: false;
            referencedRelation: "clients";
            referencedColumns: ["id"];
          },
        ];
      };
      report_events: {
        Row: {
          created_at: string;
          id: number;
          metadata: NonNullable<Json>;
          report_id: string;
          type: Database["public"]["Enums"]["report_event_type"];
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: never;
          metadata?: NonNullable<Json>;
          report_id: string;
          type: Database["public"]["Enums"]["report_event_type"];
          user_id?: string;
        };
        Update: {
          created_at?: string;
          id?: never;
          metadata?: NonNullable<Json>;
          report_id?: string;
          type?: Database["public"]["Enums"]["report_event_type"];
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "report_events_report_id_fkey";
            columns: ["report_id"];
            isOneToOne: false;
            referencedRelation: "reports";
            referencedColumns: ["id"];
          },
        ];
      };
      reports: {
        Row: {
          client_id: string;
          copied_at: string | null;
          created_at: string;
          final_content: NonNullable<Json>;
          follow_ups: NonNullable<Json>;
          generated_content: NonNullable<Json>;
          generation_ms: number;
          id: string;
          input_tokens: number;
          kind: Database["public"]["Enums"]["report_kind"];
          model: string;
          output_tokens: number;
          project_id: string | null;
          raw_notes: string;
          report_date: string;
          tone: Database["public"]["Enums"]["report_tone"];
          updated_at: string;
          user_id: string;
          week_start: string;
        };
        ComputedFields: never;
        Insert: {
          client_id: string;
          copied_at?: string | null;
          created_at?: string;
          final_content: NonNullable<Json>;
          follow_ups?: NonNullable<Json>;
          generated_content: NonNullable<Json>;
          generation_ms: number;
          id?: string;
          input_tokens?: number;
          kind?: Database["public"]["Enums"]["report_kind"];
          model: string;
          output_tokens?: number;
          project_id?: string | null;
          raw_notes: string;
          report_date: string;
          tone: Database["public"]["Enums"]["report_tone"];
          updated_at?: string;
          user_id?: string;
          week_start: string;
        };
        Update: {
          client_id?: string;
          copied_at?: string | null;
          created_at?: string;
          final_content?: NonNullable<Json>;
          follow_ups?: NonNullable<Json>;
          generated_content?: NonNullable<Json>;
          generation_ms?: number;
          id?: string;
          input_tokens?: number;
          kind?: Database["public"]["Enums"]["report_kind"];
          model?: string;
          output_tokens?: number;
          project_id?: string | null;
          raw_notes?: string;
          report_date?: string;
          tone?: Database["public"]["Enums"]["report_tone"];
          updated_at?: string;
          user_id?: string;
          week_start?: string;
        };
        Relationships: [
          {
            foreignKeyName: "reports_client_id_fkey";
            columns: ["client_id"];
            isOneToOne: false;
            referencedRelation: "clients";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reports_project_fkey";
            columns: ["project_id", "client_id"];
            isOneToOne: false;
            referencedRelation: "projects";
            referencedColumns: ["id", "client_id"];
          },
        ];
      };
      user_settings: {
        Row: {
          created_at: string;
          density: Database["public"]["Enums"]["density"];
          display_name: string | null;
          palette: Database["public"]["Enums"]["app_palette"];
          reduce_motion: boolean;
          sign_off: string | null;
          text_size: Database["public"]["Enums"]["text_size"];
          theme: Database["public"]["Enums"]["app_theme"];
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          density?: Database["public"]["Enums"]["density"];
          display_name?: string | null;
          palette?: Database["public"]["Enums"]["app_palette"];
          reduce_motion?: boolean;
          sign_off?: string | null;
          text_size?: Database["public"]["Enums"]["text_size"];
          theme?: Database["public"]["Enums"]["app_theme"];
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          density?: Database["public"]["Enums"]["density"];
          display_name?: string | null;
          palette?: Database["public"]["Enums"]["app_palette"];
          reduce_motion?: boolean;
          sign_off?: string | null;
          text_size?: Database["public"]["Enums"]["text_size"];
          theme?: Database["public"]["Enums"]["app_theme"];
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      app_palette: "mono" | "ocean" | "teal" | "forest" | "plum" | "pink" | "ember";
      app_theme: "system" | "light" | "dark";
      density: "compact" | "comfortable";
      report_event_type: "generated" | "regenerated" | "edited" | "copied";
      report_kind: "weekly" | "daily";
      report_tone: "formal" | "friendly" | "concise";
      text_size: "standard" | "large";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

// ---------------------------------------------------------------------------
// Project helper aliases (not generated)
// ---------------------------------------------------------------------------

type PublicSchema = Database["public"];
export type TableRow<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Row"];
export type TableInsert<T extends keyof PublicSchema["Tables"]> =
  PublicSchema["Tables"][T]["Insert"];
export type TableUpdate<T extends keyof PublicSchema["Tables"]> =
  PublicSchema["Tables"][T]["Update"];
