/**
 * Database types for the tables the app reads and writes, in Supabase's generated format.
 * Generated from the live project schema (supabase/migrations) and trimmed to the tables in use.
 * Regenerate the full set with the Supabase CLI or MCP `generate_typescript_types` when
 * migrations change, and keep this file in step.
 */
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  __InternalSupabase: { PostgrestVersion: "17.2" };
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          user_id: string;
          full_name: string | null;
          phone: string | null;
          email: string | null;
          state: string | null;
          employment_type: string | null;
          pay_frequency: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          full_name?: string | null;
          phone?: string | null;
          email?: string | null;
          state?: string | null;
          employment_type?: string | null;
          pay_frequency?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          full_name?: string | null;
          phone?: string | null;
          email?: string | null;
          state?: string | null;
          employment_type?: string | null;
          pay_frequency?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      identity_checks: {
        Row: {
          id: string;
          user_id: string;
          provider: string;
          status: string;
          id_type: string;
          id_hash: string | null;
          id_last4: string | null;
          name_match: boolean | null;
          checked_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          provider: string;
          status: string;
          id_type: string;
          id_hash?: string | null;
          id_last4?: string | null;
          name_match?: boolean | null;
          checked_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          provider?: string;
          status?: string;
          id_type?: string;
          id_hash?: string | null;
          id_last4?: string | null;
          name_match?: boolean | null;
          checked_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      consents: {
        Row: {
          id: string;
          user_id: string | null;
          type: string;
          partner_id: string | null;
          wording_version: string;
          wording_text: string;
          granted_at: string;
          withdrawn_at: string | null;
          ip: unknown;
          device: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          type: string;
          partner_id?: string | null;
          wording_version: string;
          wording_text: string;
          granted_at?: string;
          withdrawn_at?: string | null;
          ip?: unknown;
          device?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string | null;
          type?: string;
          partner_id?: string | null;
          wording_version?: string;
          wording_text?: string;
          granted_at?: string;
          withdrawn_at?: string | null;
          ip?: unknown;
          device?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      credit_reports: {
        Row: {
          id: string;
          user_id: string;
          bureau: string;
          file_status: string;
          pulled_at: string;
          score: number | null;
          score_band: string | null;
          raw_report_encrypted: string | null;
          source: string;
          consent_id: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          bureau: string;
          file_status: string;
          pulled_at?: string;
          score?: number | null;
          score_band?: string | null;
          raw_report_encrypted?: string | null;
          source?: string;
          consent_id: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          bureau?: string;
          file_status?: string;
          pulled_at?: string;
          score?: number | null;
          score_band?: string | null;
          raw_report_encrypted?: string | null;
          source?: string;
          consent_id?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      report_accounts: {
        Row: {
          id: string;
          user_id: string;
          report_id: string;
          account_type: string;
          lender_name: string;
          status: string;
          balance: number;
          original_amount: number;
          opened_on: string | null;
          closed_on: string | null;
          payments_on_time: number;
          payments_late: number;
          last_late_date: string | null;
          monthly_history: string[];
          name_matches: boolean;
          address_matches: boolean;
          phone_matches: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          report_id: string;
          account_type: string;
          lender_name: string;
          status: string;
          balance: number;
          original_amount: number;
          opened_on?: string | null;
          closed_on?: string | null;
          payments_on_time?: number;
          payments_late?: number;
          last_late_date?: string | null;
          monthly_history?: string[];
          name_matches?: boolean;
          address_matches?: boolean;
          phone_matches?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          report_id?: string;
          account_type?: string;
          lender_name?: string;
          status?: string;
          balance?: number;
          original_amount?: number;
          opened_on?: string | null;
          closed_on?: string | null;
          payments_on_time?: number;
          payments_late?: number;
          last_late_date?: string | null;
          monthly_history?: string[];
          name_matches?: boolean;
          address_matches?: boolean;
          phone_matches?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      report_enquiries: {
        Row: {
          id: string;
          user_id: string;
          report_id: string;
          lender_name: string;
          enquiry_date: string;
          purpose: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          report_id: string;
          lender_name: string;
          enquiry_date: string;
          purpose?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          report_id?: string;
          lender_name?: string;
          enquiry_date?: string;
          purpose?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      score_history: {
        Row: {
          id: string;
          user_id: string;
          report_id: string | null;
          score: number;
          recorded_at: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          report_id?: string | null;
          score: number;
          recorded_at: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          report_id?: string | null;
          score?: number;
          recorded_at?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      example_sms_inbox: {
        Row: { id: string; phone: string; body: string; created_at: string; updated_at: string };
        Insert: {
          id?: string;
          phone: string;
          body: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          phone?: string;
          body?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: { [_ in never]: never };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};
