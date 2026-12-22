// Database types in the shape `supabase gen types typescript` produces.
// Written by hand to match supabase/migrations until the project is linked;
// then regenerate with: supabase gen types typescript --linked > lib/db/types.ts

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      habit_slots: {
        Row: { user_id: string; slot: number; name: string; goal: number; period: string; updated_at: string };
        Insert: { user_id?: string; slot: number; name: string; goal: number; period: string; updated_at?: string };
        Update: { user_id?: string; slot?: number; name?: string; goal?: number; period?: string; updated_at?: string };
        Relationships: [];
      };
      habit_counts: {
        Row: { user_id: string; day: string; name: string; count: number };
        Insert: { user_id?: string; day: string; name: string; count: number };
        Update: { user_id?: string; day?: string; name?: string; count?: number };
        Relationships: [];
      };
      habit_undo: {
        Row: { id: number; user_id: string; day: string; name: string; created_at: string };
        Insert: { id?: never; user_id?: string; day: string; name: string; created_at?: string };
        Update: { id?: never; user_id?: string; day?: string; name?: string; created_at?: string };
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      habit_tap: { Args: { p_slot: number }; Returns: undefined };
      habit_undo_last: { Args: Record<PropertyKey, never>; Returns: undefined };
      habit_today: { Args: Record<PropertyKey, never>; Returns: string };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};
