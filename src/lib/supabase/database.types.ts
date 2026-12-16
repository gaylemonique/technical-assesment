// Types for the `public` schema, matching supabase/migrations.
// Regenerate after schema changes (see AGENTS.md → Database).

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      clients: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          contact_name: string | null;
          tone: Database["public"]["Enums"]["report_tone"];
          style_notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          name: string;
          contact_name?: string | null;
          tone?: Database["public"]["Enums"]["report_tone"];
          style_notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          contact_name?: string | null;
          tone?: Database["public"]["Enums"]["report_tone"];
          style_notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      reports: {
        Row: {
          id: string;
          user_id: string;
          client_id: string;
          week_start: string;
          raw_notes: string;
          tone: Database["public"]["Enums"]["report_tone"];
          generated_content: Json;
          final_content: Json;
          model: string;
          generation_ms: number;
          input_tokens: number;
          output_tokens: number;
          copied_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          client_id: string;
          week_start: string;
          raw_notes: string;
          tone: Database["public"]["Enums"]["report_tone"];
          generated_content: Json;
          final_content: Json;
          model: string;
          generation_ms: number;
          input_tokens?: number;
          output_tokens?: number;
          copied_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          client_id?: string;
          week_start?: string;
          raw_notes?: string;
          tone?: Database["public"]["Enums"]["report_tone"];
          generated_content?: Json;
          final_content?: Json;
          model?: string;
          generation_ms?: number;
          input_tokens?: number;
          output_tokens?: number;
          copied_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "reports_client_id_fkey";
            columns: ["client_id"];
            isOneToOne: false;
            referencedRelation: "clients";
            referencedColumns: ["id"];
          },
        ];
      };
      report_events: {
        Row: {
          id: number;
          user_id: string;
          report_id: string;
          type: Database["public"]["Enums"]["report_event_type"];
          metadata: Json;
          created_at: string;
        };
        Insert: {
          id?: never;
          user_id?: string;
          report_id: string;
          type: Database["public"]["Enums"]["report_event_type"];
          metadata?: Json;
          created_at?: string;
        };
        Update: {
          id?: never;
          user_id?: string;
          report_id?: string;
          type?: Database["public"]["Enums"]["report_event_type"];
          metadata?: Json;
          created_at?: string;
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
    };
    Views: Record<never, never>;
    Functions: Record<never, never>;
    Enums: {
      report_tone: "formal" | "friendly" | "concise";
      report_event_type: "generated" | "regenerated" | "edited" | "copied";
    };
    CompositeTypes: Record<never, never>;
  };
};

type PublicSchema = Database["public"];
export type TableRow<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Row"];
export type TableInsert<T extends keyof PublicSchema["Tables"]> =
  PublicSchema["Tables"][T]["Insert"];
export type TableUpdate<T extends keyof PublicSchema["Tables"]> =
  PublicSchema["Tables"][T]["Update"];
