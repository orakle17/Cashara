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
      goals: {
        Row: {
          id: string;
          user_id: string;
          category: string;
          description: string | null;
          target_date: string | null;
          active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          category: string;
          description?: string | null;
          target_date?: string | null;
          active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          category?: string;
          description?: string | null;
          target_date?: string | null;
          active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      tip_templates: {
        Row: {
          id: string;
          finding_type: string;
          version: number;
          title_template: string;
          detail_template: string;
          active: boolean;
          approved_at: string | null;
          approved_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          finding_type: string;
          version?: number;
          title_template: string;
          detail_template: string;
          active?: boolean;
          approved_at?: string | null;
          approved_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          finding_type?: string;
          version?: number;
          title_template?: string;
          detail_template?: string;
          active?: boolean;
          approved_at?: string | null;
          approved_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      tip_sets: {
        Row: {
          id: string;
          user_id: string;
          report_id: string | null;
          goal_id: string | null;
          rules_version: string;
          generated_at: string;
          active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          report_id?: string | null;
          goal_id?: string | null;
          rules_version: string;
          generated_at?: string;
          active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          report_id?: string | null;
          goal_id?: string | null;
          rules_version?: string;
          generated_at?: string;
          active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      tips: {
        Row: {
          id: string;
          user_id: string;
          tip_set_id: string;
          template_id: string | null;
          sort_order: number;
          title: string;
          detail: string;
          state: string;
          progress_current: number | null;
          progress_target: number | null;
          due_date: string | null;
          finding_key: string;
          finding_type: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          tip_set_id: string;
          template_id?: string | null;
          sort_order: number;
          title: string;
          detail: string;
          state?: string;
          progress_current?: number | null;
          progress_target?: number | null;
          due_date?: string | null;
          finding_key: string;
          finding_type?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          tip_set_id?: string;
          template_id?: string | null;
          sort_order?: number;
          title?: string;
          detail?: string;
          state?: string;
          progress_current?: number | null;
          progress_target?: number | null;
          due_date?: string | null;
          finding_key?: string;
          finding_type?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      tip_feedback: {
        Row: {
          id: string;
          user_id: string | null;
          tip_id: string | null;
          template_id: string | null;
          note: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          tip_id?: string | null;
          template_id?: string | null;
          note?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string | null;
          tip_id?: string | null;
          template_id?: string | null;
          note?: string | null;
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
