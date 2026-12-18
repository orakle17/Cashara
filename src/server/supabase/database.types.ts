/**
 * Database types for the tables the app reads and writes, in Supabase's generated format.
 * Generated from the live project schema (supabase/migrations) and trimmed to the tables in use.
 * Regenerate the full set with the Supabase CLI or MCP `generate_typescript_types` when
 * migrations change, and keep this file in step.
 */
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

/** A table whose Insert needs only the listed columns (the rest have defaults or are optional). */
type Table<Row, Required extends keyof Row> = {
  Row: Row;
  Insert: Pick<Row, Required> & Partial<Omit<Row, Required>>;
  Update: Partial<Row>;
  Relationships: [];
};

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
          language: string;
          reminders: boolean;
          last_reminded_at: string | null;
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
          reminders?: boolean;
          last_reminded_at?: string | null;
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
          reminders?: boolean;
          last_reminded_at?: string | null;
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
      disputes: Table<
        {
          id: string;
          user_id: string;
          report_account_id: string | null;
          report_enquiry_id: string | null;
          reason: string;
          user_note: string | null;
          status: string;
          bureau_reference: string | null;
          resolved_at: string | null;
          consent_id: string | null;
          created_at: string;
          updated_at: string;
        },
        "user_id" | "reason"
      >;
      dispute_events: Table<
        {
          id: string;
          dispute_id: string;
          user_id: string;
          status: string;
          message: string | null;
          created_at: string;
          updated_at: string;
        },
        "dispute_id" | "user_id" | "status"
      >;
      dispute_notes: Table<
        {
          id: string;
          dispute_id: string;
          staff_id: string;
          note: string;
          created_at: string;
          updated_at: string;
        },
        "dispute_id" | "staff_id" | "note"
      >;
      staff_members: Table<
        {
          id: string;
          user_id: string;
          display_name: string;
          role: string;
          active: boolean;
          created_at: string;
          updated_at: string;
        },
        "user_id" | "display_name" | "role"
      >;
      referrals: Table<
        {
          id: string;
          user_id: string;
          product_id: string;
          consent_id: string;
          status: string;
          partner_reference: string | null;
          fee_amount: number | null;
          reference: string | null;
          amount: number | null;
          term_months: number | null;
          monthly: number | null;
          total_cost: number | null;
          created_at: string;
          updated_at: string;
        },
        "user_id" | "product_id" | "consent_id"
      >;
      pilot_uploads: Table<
        {
          id: string;
          user_id: string;
          consent_id: string;
          full_name: string;
          files: Json;
          status: string;
          entry: Json | null;
          entered_by: string | null;
          checked_by: string | null;
          message: string | null;
          report_id: string | null;
          published_at: string | null;
          created_at: string;
          updated_at: string;
        },
        "user_id" | "consent_id" | "full_name" | "files"
      >;
      launch_confirmations: Table<
        {
          id: string;
          key: string;
          confirmed_by: string;
          note: string;
          confirmed_at: string;
          created_at: string;
          updated_at: string;
        },
        "key" | "confirmed_by" | "note"
      >;
      app_settings: Table<
        {
          id: string;
          key: string;
          value: Json | null;
          note: string | null;
          created_at: string;
          updated_at: string;
        },
        "key"
      >;
      partners: Table<
        {
          id: string;
          name: string;
          type: string;
          licence_number: string | null;
          regulator: string | null;
          status: string;
          is_example: boolean;
          created_at: string;
          updated_at: string;
        },
        "name" | "type"
      >;
      products: Table<
        {
          id: string;
          partner_id: string;
          category: string;
          name: string;
          description: string | null;
          pricing: string;
          amount: number | null;
          deposit: number;
          monthly: number | null;
          term_months: number | null;
          min_amount: number | null;
          max_amount: number | null;
          min_term: number | null;
          max_term: number | null;
          monthly_rate_pct: number | null;
          upfront_fee_pct: number;
          interest_method: string;
          reports_to_crc: boolean;
          fee_amount: number;
          preapproval: boolean;
          preapproval_needs_id: boolean;
          check_shows_on_report: string;
          total_cost: number | null;
          rules: Json;
          apply_url: string | null;
          active: boolean;
          is_example: boolean;
          created_at: string;
          updated_at: string;
        },
        "partner_id" | "category" | "name"
      >;
      referral_events: Table<
        {
          id: string;
          referral_id: string;
          user_id: string;
          status: string;
          created_at: string;
          updated_at: string;
        },
        "referral_id" | "user_id" | "status"
      >;
      offer_searches: Table<
        {
          id: string;
          user_id: string;
          category: string;
          purpose: string;
          amount: number | null;
          term_months: number | null;
          created_at: string;
          updated_at: string;
        },
        "user_id" | "category" | "purpose"
      >;
      audit_log: Table<
        {
          id: string;
          actor: string;
          actor_role: string | null;
          action: string;
          target_table: string;
          target_id: string | null;
          at: string;
          created_at: string;
          updated_at: string;
        },
        "actor" | "action" | "target_table"
      >;
      preapproval_checks: Table<
        {
          id: string;
          user_id: string;
          product_id: string;
          consent_id: string;
          outcome: string;
          is_example: boolean;
          checked_at: string;
          created_at: string;
          updated_at: string;
        },
        "user_id" | "product_id" | "consent_id" | "outcome"
      >;
      credit_builder_waitlist: Table<
        {
          id: string;
          user_id: string;
          notified_at: string | null;
          created_at: string;
          updated_at: string;
        },
        "user_id"
      >;
      guides: Table<
        {
          id: string;
          slug: string;
          topic: string;
          title: string;
          summary: string;
          body: string;
          sort_order: number;
          published: boolean;
          language: string;
          updated_by: string | null;
          created_at: string;
          updated_at: string;
        },
        "slug" | "topic" | "title" | "summary" | "body"
      >;
      feature_switches: Table<
        {
          id: string;
          key: string;
          enabled: boolean;
          note: string | null;
          updated_by: string | null;
          created_at: string;
          updated_at: string;
        },
        "key"
      >;
      feature_switch_changes: Table<
        {
          id: string;
          key: string;
          enabled: boolean;
          note: string;
          changed_by: string | null;
          created_at: string;
          updated_at: string;
        },
        "key" | "enabled" | "note"
      >;
      notifications: Table<
        {
          id: string;
          user_id: string;
          type: string;
          title: string;
          body: string;
          read_at: string | null;
          link: string | null;
          created_at: string;
          updated_at: string;
        },
        "user_id" | "type" | "title" | "body"
      >;
    };
    Views: { [_ in never]: never };
    Functions: {
      raise_dispute: {
        Args: {
          p_report_account_id: string | null;
          p_report_enquiry_id: string | null;
          p_reason: string;
          p_note: string | null;
          p_wording_version: string;
          p_wording_text: string;
          p_ip: string | null;
          p_device: string | null;
        };
        Returns: string;
      };
      withdraw_dispute: { Args: { p_dispute_id: string }; Returns: undefined };
      staff_role: { Args: { p_staff_user_id: string }; Returns: string | null };
      staff_update_dispute: {
        Args: {
          p_staff_user_id: string;
          p_dispute_id: string;
          p_status: string | null;
          p_message: string | null;
          p_bureau_reference: string | null;
        };
        Returns: undefined;
      };
      staff_add_dispute_note: {
        Args: { p_staff_user_id: string; p_dispute_id: string; p_note: string };
        Returns: undefined;
      };
      start_pilot_upload: {
        Args: {
          p_full_name: string;
          p_files: Json;
          p_wording_version: string;
          p_wording_text: string;
          p_ip: string | null;
          p_device: string | null;
        };
        Returns: string;
      };
      staff_member_id: { Args: { p_staff_user_id: string }; Returns: string | null };
      staff_save_pilot_entry: {
        Args: { p_staff_user_id: string; p_upload_id: string; p_entry: Json; p_submit: boolean };
        Returns: undefined;
      };
      staff_return_pilot: {
        Args: {
          p_staff_user_id: string;
          p_upload_id: string;
          p_to: string;
          p_message: string | null;
        };
        Returns: undefined;
      };
      staff_publish_pilot: {
        Args: { p_staff_user_id: string; p_upload_id: string; p_report_id: string };
        Returns: undefined;
      };
      set_language: { Args: { p_language: string }; Returns: undefined };
      staff_set_feature: {
        Args: { p_staff_user_id: string; p_key: string; p_enabled: boolean; p_note: string };
        Returns: undefined;
      };
      staff_set_launch_item: {
        Args: { p_staff_user_id: string; p_key: string; p_confirmed: boolean; p_note: string };
        Returns: undefined;
      };
      apply_retention: { Args: Record<string, never>; Returns: Json };
      start_handoff: {
        Args: {
          p_product_id: string;
          p_amount: number;
          p_term_months: number;
          p_monthly: number;
          p_total_cost: number;
          p_wording_version: string;
          p_wording_text: string;
          p_ip: string | null;
          p_device: string | null;
        };
        Returns: string;
      };
      staff_update_handoff: {
        Args: {
          p_staff_user_id: string;
          p_referral_id: string;
          p_status: string | null;
          p_partner_reference: string | null;
          p_fee_amount: number | null;
        };
        Returns: undefined;
      };
      start_preapproval: {
        Args: {
          p_product_id: string;
          p_wording_version: string;
          p_wording_text: string;
          p_ip: string | null;
          p_device: string | null;
        };
        Returns: string;
      };
      send_monthly_reminders: { Args: Record<string, never>; Returns: number };
      staff_notify_waitlist: { Args: { p_staff_user_id: string }; Returns: number };
      withdraw_consent: { Args: { p_consent_id: string }; Returns: undefined };
      prepare_account_deletion: { Args: { p_user_id: string }; Returns: undefined };
      log_data_download: { Args: Record<string, never>; Returns: undefined };
      staff_log_view: {
        Args: { p_staff_user_id: string; p_target_table: string; p_target_id: string | null };
        Returns: undefined;
      };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};
