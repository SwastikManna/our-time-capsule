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
    PostgrestVersion: "14.4"
  }
  public: {
    Tables: {
      allowed_users: {
        Row: {
          created_at: string
          email: string
          id: string
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
        }
        Relationships: []
      }
      capsule_members: {
        Row: {
          capsule_id: string
          id: string
          joined_at: string
          role: string
          user_id: string
        }
        Insert: {
          capsule_id: string
          id?: string
          joined_at?: string
          role?: string
          user_id: string
        }
        Update: {
          capsule_id?: string
          id?: string
          joined_at?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "capsule_members_capsule_id_fkey"
            columns: ["capsule_id"]
            isOneToOne: false
            referencedRelation: "capsules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "capsule_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      capsules: {
        Row: {
          allow_member_invites: boolean
          active_custom_theme_name: string | null
          created_at: string
          created_by: string | null
          custom_background_color: string | null
          custom_background_opacity: number | null
          custom_hero_brightness: number | null
          custom_highlight_color: string | null
          custom_hero_mist_opacity: number | null
          custom_hero_overlay_opacity: number | null
          custom_hero_title_color: string | null
          custom_navbar_color: string | null
          custom_navbar_text_color: string | null
          custom_page_background_opacities: Json | null
          custom_page_background_brightness: Json | null
          custom_font_family: string | null
          custom_font_scale: string | null
          custom_page_backgrounds: Json | null
          custom_page_background_image_paths: Json | null
          custom_page_background_images: Json | null
          custom_page_surface_colors: Json | null
          custom_page_surface_opacities: Json | null
          custom_page_navbar_text_colors: Json | null
          custom_page_navbar_colors: Json | null
          custom_page_text_colors: Json | null
          custom_text_color: string | null
          custom_themes: Json | null
          theme_mood: string | null
          hero_image_path: string | null
          hero_image_url: string | null
          id: string
          invite_code: string
          name: string
          type: Database["public"]["Enums"]["capsule_type"]
          updated_at: string
        }
        Insert: {
          allow_member_invites?: boolean
          active_custom_theme_name?: string | null
          created_at?: string
          created_by?: string | null
          custom_background_color?: string | null
          custom_background_opacity?: number | null
          custom_hero_brightness?: number | null
          custom_highlight_color?: string | null
          custom_hero_mist_opacity?: number | null
          custom_hero_overlay_opacity?: number | null
          custom_hero_title_color?: string | null
          custom_navbar_color?: string | null
          custom_navbar_text_color?: string | null
          custom_page_background_opacities?: Json | null
          custom_page_background_brightness?: Json | null
          custom_font_family?: string | null
          custom_font_scale?: string | null
          custom_page_backgrounds?: Json | null
          custom_page_background_image_paths?: Json | null
          custom_page_background_images?: Json | null
          custom_page_surface_colors?: Json | null
          custom_page_surface_opacities?: Json | null
          custom_page_navbar_text_colors?: Json | null
          custom_page_navbar_colors?: Json | null
          custom_page_text_colors?: Json | null
          custom_text_color?: string | null
          custom_themes?: Json | null
          theme_mood?: string | null
          hero_image_path?: string | null
          hero_image_url?: string | null
          id?: string
          invite_code?: string
          name: string
          type?: Database["public"]["Enums"]["capsule_type"]
          updated_at?: string
        }
        Update: {
          allow_member_invites?: boolean
          active_custom_theme_name?: string | null
          created_at?: string
          created_by?: string | null
          custom_background_color?: string | null
          custom_background_opacity?: number | null
          custom_hero_brightness?: number | null
          custom_highlight_color?: string | null
          custom_hero_mist_opacity?: number | null
          custom_hero_overlay_opacity?: number | null
          custom_hero_title_color?: string | null
          custom_navbar_color?: string | null
          custom_navbar_text_color?: string | null
          custom_page_background_opacities?: Json | null
          custom_page_background_brightness?: Json | null
          custom_font_family?: string | null
          custom_font_scale?: string | null
          custom_page_backgrounds?: Json | null
          custom_page_background_image_paths?: Json | null
          custom_page_background_images?: Json | null
          custom_page_surface_colors?: Json | null
          custom_page_surface_opacities?: Json | null
          custom_page_navbar_text_colors?: Json | null
          custom_page_navbar_colors?: Json | null
          custom_page_text_colors?: Json | null
          custom_text_color?: string | null
          custom_themes?: Json | null
          theme_mood?: string | null
          hero_image_path?: string | null
          hero_image_url?: string | null
          id?: string
          invite_code?: string
          name?: string
          type?: Database["public"]["Enums"]["capsule_type"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "capsules_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      event_images: {
        Row: {
          caption: string | null
          created_at: string
          emotion: string | null
          event_id: string
          id: string
          perspective_id: string | null
          sort_order: number
          storage_path: string
          url: string
        }
        Insert: {
          caption?: string | null
          created_at?: string
          emotion?: string | null
          event_id: string
          id?: string
          perspective_id?: string | null
          sort_order?: number
          storage_path: string
          url: string
        }
        Update: {
          caption?: string | null
          created_at?: string
          emotion?: string | null
          event_id?: string
          id?: string
          perspective_id?: string | null
          sort_order?: number
          storage_path?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_images_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_images_perspective_id_fkey"
            columns: ["perspective_id"]
            isOneToOne: false
            referencedRelation: "event_perspectives"
            referencedColumns: ["id"]
          },
        ]
      }
      event_perspectives: {
        Row: {
          created_at: string
          emotion: string | null
          event_id: string
          id: string
          story: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          emotion?: string | null
          event_id: string
          id?: string
          story?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          emotion?: string | null
          event_id?: string
          id?: string
          story?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_perspectives_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_perspectives_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      memory_photo_cleanup: {
        Row: {
          capsule_id: string
          created_at: string
          event_id: string
          requested_by: string
        }
        Insert: {
          capsule_id: string
          created_at?: string
          event_id: string
          requested_by: string
        }
        Update: {
          capsule_id?: string
          created_at?: string
          event_id?: string
          requested_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "memory_photo_cleanup_capsule_id_fkey"
            columns: ["capsule_id"]
            isOneToOne: false
            referencedRelation: "capsules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "memory_photo_cleanup_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "memory_photo_cleanup_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          actor_id: string | null
          capsule_id: string
          created_at: string
          event_id: string | null
          id: string
          read_at: string | null
          type: string
          user_id: string
        }
        Insert: {
          actor_id?: string | null
          capsule_id: string
          created_at?: string
          event_id?: string | null
          id?: string
          read_at?: string | null
          type: string
          user_id: string
        }
        Update: {
          actor_id?: string | null
          capsule_id?: string
          created_at?: string
          event_id?: string | null
          id?: string
          read_at?: string | null
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_capsule_id_fkey"
            columns: ["capsule_id"]
            isOneToOne: false
            referencedRelation: "capsules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          capsule_id: string
          created_at: string
          created_by: string | null
          description: string | null
          event_date: string
          id: string
          tags: string[] | null
          title: string
          updated_at: string
        }
        Insert: {
          capsule_id: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          event_date: string
          id?: string
          tags?: string[] | null
          title: string
          updated_at?: string
        }
        Update: {
          capsule_id?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          event_date?: string
          id?: string
          tags?: string[] | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "events_capsule_id_fkey"
            columns: ["capsule_id"]
            isOneToOne: false
            referencedRelation: "capsules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          bio: string | null
          created_at: string
          date_of_birth: string | null
          display_name: string | null
          email: string
          full_name: string | null
          id: string
          phone: string | null
          username: string | null
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          date_of_birth?: string | null
          display_name?: string | null
          email: string
          full_name?: string | null
          id: string
          phone?: string | null
          username?: string | null
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          date_of_birth?: string | null
          display_name?: string | null
          email?: string
          full_name?: string | null
          id?: string
          phone?: string | null
          username?: string | null
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      delete_current_user_account: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      join_capsule_by_code: {
        Args: {
          invite_code_input: string
        }
        Returns: string
      }
    }
    Enums: {
      capsule_type: "couple" | "group"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
      capsule_type: ["couple", "group"],
    },
  },
} as const
