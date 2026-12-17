// Fichier généré à partir du schéma Supabase (ne pas modifier à la main).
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
      buvette_catalog: {
        Row: {
          id: number
          products: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: number
          products: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          id?: number
          products?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: []
      }
      buvette_sales: {
        Row: {
          cancelled_at: string | null
          created_at: string
          day: string
          id: string
          lines: NonNullable<Json>
          method: string
          received_cents: number | null
          sold_at: string
          sold_by: string | null
          total_cents: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cancelled_at?: string | null
          created_at?: string
          day: string
          id: string
          lines: NonNullable<Json>
          method: string
          received_cents?: number | null
          sold_at: string
          sold_by?: string | null
          total_cents: number
          updated_at?: string
        }
        Update: {
          cancelled_at?: string | null
          created_at?: string
          day?: string
          id?: string
          lines?: NonNullable<Json>
          method?: string
          received_cents?: number | null
          sold_at?: string
          sold_by?: string | null
          total_cents?: number
          updated_at?: string
        }
        Relationships: []
      }
      club_settings: {
        Row: {
          accent_color: string
          acronym: string
          facebook_url: string | null
          fff_club_no: number | null
          first_team_competition: string
          first_team_name: string
          founded_year: number
          id: number
          instagram_url: string | null
          logo_path: string | null
          motm_allow_self_vote: boolean
          motm_default_hours: number
          motm_supporters_can_vote: boolean
          name: string
          pred_points_exact: number
          pred_points_result: number
          primary_color: string
          secondary_color: string
          short_name: string
          stadium_address: string
          stadium_name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accent_color: string
          acronym: string
          facebook_url?: string | null
          fff_club_no?: number | null
          first_team_competition: string
          first_team_name: string
          founded_year: number
          id?: number
          instagram_url?: string | null
          logo_path?: string | null
          motm_allow_self_vote?: boolean
          motm_default_hours?: number
          motm_supporters_can_vote?: boolean
          name: string
          pred_points_exact?: number
          pred_points_result?: number
          primary_color: string
          secondary_color: string
          short_name: string
          stadium_address: string
          stadium_name: string
          updated_at?: string
        }
        Update: {
          accent_color?: string
          acronym?: string
          facebook_url?: string | null
          fff_club_no?: number | null
          first_team_competition?: string
          first_team_name?: string
          founded_year?: number
          id?: number
          instagram_url?: string | null
          logo_path?: string | null
          motm_allow_self_vote?: boolean
          motm_default_hours?: number
          motm_supporters_can_vote?: boolean
          name?: string
          pred_points_exact?: number
          pred_points_result?: number
          primary_color?: string
          secondary_color?: string
          short_name?: string
          stadium_address?: string
          stadium_name?: string
          updated_at?: string
        }
        Relationships: []
      }
      fff_sync_runs: {
        Row: {
          automatic: boolean
          created_count: number
          error: string | null
          id: number
          ran_at: string
          ran_by: string | null
          standings_count: number
          updated_count: number
        }
        ComputedFields: never
        Insert: {
          automatic?: boolean
          created_count?: number
          error?: string | null
          id?: never
          ran_at?: string
          ran_by?: string | null
          standings_count?: number
          updated_count?: number
        }
        Update: {
          automatic?: boolean
          created_count?: number
          error?: string | null
          id?: never
          ran_at?: string
          ran_by?: string | null
          standings_count?: number
          updated_count?: number
        }
        Relationships: []
      }
      idea_wishlists: {
        Row: {
          note: string
          picks: NonNullable<Json>
          profile_id: string
          sent_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          note?: string
          picks?: NonNullable<Json>
          profile_id?: string
          sent_at?: string | null
          updated_at?: string
        }
        Update: {
          note?: string
          picks?: NonNullable<Json>
          profile_id?: string
          sent_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      invitations: {
        Row: {
          created_at: string
          created_by: string | null
          expires_at: string
          id: string
          label: string | null
          max_uses: number | null
          revoked_at: string | null
          role: Database["public"]["Enums"]["app_role"]
          token: string
          use_count: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          expires_at?: string
          id?: string
          label?: string | null
          max_uses?: number | null
          revoked_at?: string | null
          role: Database["public"]["Enums"]["app_role"]
          token?: string
          use_count?: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          expires_at?: string
          id?: string
          label?: string | null
          max_uses?: number | null
          revoked_at?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          token?: string
          use_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "invitations_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      lineup_favorites: {
        Row: {
          created_at: string
          lineup_id: string
          profile_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          lineup_id: string
          profile_id?: string
        }
        Update: {
          created_at?: string
          lineup_id?: string
          profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lineup_favorites_lineup_id_fkey"
            columns: ["lineup_id"]
            isOneToOne: false
            referencedRelation: "lineups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lineup_favorites_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      lineups: {
        Row: {
          bench: NonNullable<Json>
          captain_id: string | null
          created_at: string
          created_by: string | null
          format: number
          formation: string
          id: string
          is_favorite: boolean
          match_label: string
          name: string
          notes: string
          slots: NonNullable<Json>
          team_id: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bench?: NonNullable<Json>
          captain_id?: string | null
          created_at?: string
          created_by?: string | null
          format?: number
          formation: string
          id?: string
          is_favorite?: boolean
          match_label?: string
          name: string
          notes?: string
          slots?: NonNullable<Json>
          team_id: number
          updated_at?: string
        }
        Update: {
          bench?: NonNullable<Json>
          captain_id?: string | null
          created_at?: string
          created_by?: string | null
          format?: number
          formation?: string
          id?: string
          is_favorite?: boolean
          match_label?: string
          name?: string
          notes?: string
          slots?: NonNullable<Json>
          team_id?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lineups_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lineups_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      matches: {
        Row: {
          competition: string | null
          created_at: string
          created_by: string | null
          fff_ma_no: number | null
          fff_synced_at: string | null
          id: number
          is_home: boolean
          kickoff_at: string
          meeting_at: string | null
          opponent: string
          opponent_logo: string | null
          score_against: number | null
          score_for: number | null
          scorers: string | null
          season: string
          status: Database["public"]["Enums"]["match_status"]
          team_id: number
          updated_at: string
          venue_address: string | null
          venue_name: string | null
        }
        ComputedFields: never
        Insert: {
          competition?: string | null
          fff_ma_no?: number | null
          fff_synced_at?: string | null
          created_at?: string
          created_by?: string | null
          id?: never
          is_home?: boolean
          kickoff_at: string
          meeting_at?: string | null
          opponent: string
          opponent_logo?: string | null
          score_against?: number | null
          score_for?: number | null
          scorers?: string | null
          season: string
          status?: Database["public"]["Enums"]["match_status"]
          team_id: number
          updated_at?: string
          venue_address?: string | null
          venue_name?: string | null
        }
        Update: {
          competition?: string | null
          fff_ma_no?: number | null
          fff_synced_at?: string | null
          created_at?: string
          created_by?: string | null
          id?: never
          is_home?: boolean
          kickoff_at?: string
          meeting_at?: string | null
          opponent?: string
          opponent_logo?: string | null
          score_against?: number | null
          score_for?: number | null
          scorers?: string | null
          season?: string
          status?: Database["public"]["Enums"]["match_status"]
          team_id?: number
          updated_at?: string
          venue_address?: string | null
          venue_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "matches_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      member_cards: {
        Row: {
          created_at: string
          member_number: number
          profile_id: string
          token: string
          valid_season: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          member_number?: number
          profile_id: string
          token?: string
          valid_season?: string | null
        }
        Update: {
          created_at?: string
          member_number?: number
          profile_id?: string
          token?: string
          valid_season?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "member_cards_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      member_guardians: {
        Row: {
          email: string | null
          id: string
          member_id: string
          name: string
          phone: string | null
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          email?: string | null
          id?: string
          member_id: string
          name: string
          phone?: string | null
          sort_order?: number
        }
        Update: {
          email?: string | null
          id?: string
          member_id?: string
          name?: string
          phone?: string | null
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "member_guardians_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      member_teams: {
        Row: {
          member_id: string
          team_id: number
        }
        ComputedFields: never
        Insert: {
          member_id: string
          team_id: number
        }
        Update: {
          member_id?: string
          team_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "member_teams_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "member_teams_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      members: {
        Row: {
          active: boolean
          birth_year: number | null
          created_at: string
          email: string | null
          field_position: string | null
          first_name: string
          id: string
          kind: string
          last_name: string
          phone: string | null
          photo_consent: boolean | null
          photo_consent_on: string | null
          profile_id: string | null
          shirt_number: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          birth_year?: number | null
          created_at?: string
          email?: string | null
          field_position?: string | null
          first_name?: string
          id?: string
          kind?: string
          last_name: string
          phone?: string | null
          photo_consent?: boolean | null
          photo_consent_on?: string | null
          profile_id?: string | null
          shirt_number?: number | null
          updated_at?: string
        }
        Update: {
          active?: boolean
          birth_year?: number | null
          created_at?: string
          email?: string | null
          field_position?: string | null
          first_name?: string
          id?: string
          kind?: string
          last_name?: string
          phone?: string | null
          photo_consent?: boolean | null
          photo_consent_on?: string | null
          profile_id?: string | null
          shirt_number?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "members_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      news: {
        Row: {
          author_id: string | null
          body: string
          category: string
          cover_alt: string | null
          cover_path: string | null
          created_at: string
          event_at: string | null
          event_place: string | null
          id: string
          image_consent: boolean
          is_example: boolean
          photos: string[]
          pinned: boolean
          published_at: string | null
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_id?: string | null
          body?: string
          category?: string
          cover_alt?: string | null
          cover_path?: string | null
          created_at?: string
          event_at?: string | null
          event_place?: string | null
          id?: string
          image_consent?: boolean
          is_example?: boolean
          photos?: string[]
          pinned?: boolean
          published_at?: string | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          author_id?: string | null
          body?: string
          category?: string
          cover_alt?: string | null
          cover_path?: string | null
          created_at?: string
          event_at?: string | null
          event_place?: string | null
          id?: string
          image_consent?: boolean
          is_example?: boolean
          photos?: string[]
          pinned?: boolean
          published_at?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      profile_photos: {
        Row: {
          image: string
          profile_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          image: string
          profile_id?: string
          updated_at?: string
        }
        Update: {
          image?: string
          profile_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profile_photos_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          buvette_access: boolean
          created_at: string
          disabled_at: string | null
          first_name: string | null
          id: string
          last_name: string | null
          role: Database["public"]["Enums"]["app_role"]
          updated_at: string
          welcomed_at: string | null
        }
        ComputedFields: never
        Insert: {
          buvette_access?: boolean
          created_at?: string
          disabled_at?: string | null
          first_name?: string | null
          id: string
          last_name?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
          welcomed_at?: string | null
        }
        Update: {
          buvette_access?: boolean
          created_at?: string
          disabled_at?: string | null
          first_name?: string | null
          id?: string
          last_name?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
          welcomed_at?: string | null
        }
        Relationships: []
      }
      standings: {
        Row: {
          competition: string
          matchday: number | null
          poule: string | null
          rows: Json
          standings_date: string | null
          synced_at: string
          team_id: number
        }
        ComputedFields: never
        Insert: {
          competition: string
          matchday?: number | null
          poule?: string | null
          rows: Json
          standings_date?: string | null
          synced_at?: string
          team_id: number
        }
        Update: {
          competition?: string
          matchday?: number | null
          poule?: string | null
          rows?: Json
          standings_date?: string | null
          synced_at?: string
          team_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "standings_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: true
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      team_coaches: {
        Row: {
          created_at: string
          profile_id: string
          team_id: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          profile_id: string
          team_id: number
        }
        Update: {
          created_at?: string
          profile_id?: string
          team_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "team_coaches_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_coaches_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      team_rosters: {
        Row: {
          players: NonNullable<Json>
          team_id: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          players?: NonNullable<Json>
          team_id: number
          updated_at?: string
        }
        Update: {
          players?: NonNullable<Json>
          team_id?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "team_rosters_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: true
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      teams: {
        Row: {
          category: string
          created_at: string
          default_competition: string | null
          fff_key: string | null
          format: string
          id: number
          name: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          default_competition?: string | null
          fff_key?: string | null
          format?: string
          id?: never
          name: string
          sort_order?: number
        }
        Update: {
          category?: string
          created_at?: string
          default_competition?: string | null
          fff_key?: string | null
          format?: string
          id?: never
          name?: string
          sort_order?: number
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      club_accounts: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          disabled_at: string | null
          email: string
          first_name: string | null
          id: string
          last_name: string | null
          last_sign_in_at: string | null
          member_id: string | null
          member_number: number | null
          role: Database["public"]["Enums"]["app_role"]
          valid_season: string | null
        }[]
      }
      delete_account: { Args: { p_user: string }; Returns: undefined }
      import_members: { Args: { p_rows: Json }; Returns: number }
      link_member_account: { Args: { p_member: string; p_profile: string | null }; Returns: undefined }
      renew_card_token: { Args: { p_user: string }; Returns: undefined }
      save_member: {
        Args: { p_id: string | null; p_data: Json; p_teams?: number[] | null; p_guardians?: Json }
        Returns: string
      }
      set_account_disabled: { Args: { p_disabled: boolean; p_user: string }; Returns: undefined }
      set_account_name: { Args: { p_first: string; p_last: string; p_user: string }; Returns: undefined }
      set_buvette_access: { Args: { p_allowed: boolean; p_user: string }; Returns: undefined }
      verify_member_card: {
        Args: { p_token: string }
        Returns: {
          first_name: string | null
          is_valid: boolean
          last_name: string | null
          member_number: number
          photo: string | null
          role: Database["public"]["Enums"]["app_role"]
          valid_season: string | null
        }[]
      }
      set_member_role: {
        Args: {
          p_role: Database["public"]["Enums"]["app_role"]
          p_user: string
        }
        Returns: undefined
      }
      accept_invitation: {
        Args: { p_token: string }
        Returns: Database["public"]["Enums"]["app_role"]
      }
      club_members: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          email: string
          first_name: string
          id: string
          last_name: string
          last_sign_in_at: string
          role: Database["public"]["Enums"]["app_role"]
        }[]
      }
      invitation_preview: {
        Args: { p_token: string }
        Returns: {
          is_valid: boolean
          role: Database["public"]["Enums"]["app_role"]
        }[]
      }
      season_for: { Args: { ts: string }; Returns: string }
    }
    Enums: {
      app_role: "supporter" | "joueur" | "coach" | "dirigeant" | "president"
      match_status: "prevu" | "joue" | "reporte" | "annule"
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
      app_role: ["supporter", "joueur", "coach", "dirigeant", "president"],
      match_status: ["prevu", "joue", "reporte", "annule"],
    },
  },
} as const
