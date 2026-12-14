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
      admin_logs: {
        Row: {
          action: string
          admin_id: string
          created_at: string
          id: string
          meta: Json | null
          target_id: string | null
          target_type: string | null
        }
        Insert: {
          action: string
          admin_id: string
          created_at?: string
          id?: string
          meta?: Json | null
          target_id?: string | null
          target_type?: string | null
        }
        Update: {
          action?: string
          admin_id?: string
          created_at?: string
          id?: string
          meta?: Json | null
          target_id?: string | null
          target_type?: string | null
        }
        Relationships: []
      }
      broadcasts: {
        Row: {
          admin_id: string
          body: string
          created_at: string
          id: string
          recipients_count: number
          target: string
          target_seller_id: string | null
          title: string
          url: string | null
        }
        Insert: {
          admin_id: string
          body: string
          created_at?: string
          id?: string
          recipients_count?: number
          target: string
          target_seller_id?: string | null
          title: string
          url?: string | null
        }
        Update: {
          admin_id?: string
          body?: string
          created_at?: string
          id?: string
          recipients_count?: number
          target?: string
          target_seller_id?: string | null
          title?: string
          url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "broadcasts_target_seller_id_fkey"
            columns: ["target_seller_id"]
            isOneToOne: false
            referencedRelation: "sellers"
            referencedColumns: ["id"]
          },
        ]
      }
      cart_items: {
        Row: {
          created_at: string
          id: string
          negotiated_price: number | null
          negotiation_id: string | null
          product_id: string
          quantity: number
          seller_id: string
          session_id: string | null
          updated_at: string
          user_id: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          negotiated_price?: number | null
          negotiation_id?: string | null
          product_id: string
          quantity?: number
          seller_id: string
          session_id?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          negotiated_price?: number | null
          negotiation_id?: string | null
          product_id?: string
          quantity?: number
          seller_id?: string
          session_id?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cart_items_negotiation_id_fkey"
            columns: ["negotiation_id"]
            isOneToOne: false
            referencedRelation: "negotiated_prices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cart_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cart_items_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "sellers"
            referencedColumns: ["id"]
          },
        ]
      }
      conversations: {
        Row: {
          created_at: string
          customer_id: string
          flagged: boolean
          id: string
          last_message_at: string
          product_id: string | null
          seller_id: string
          status: Database["public"]["Enums"]["conversation_status"]
          store_slug: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          customer_id: string
          flagged?: boolean
          id?: string
          last_message_at?: string
          product_id?: string | null
          seller_id: string
          status?: Database["public"]["Enums"]["conversation_status"]
          store_slug: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          customer_id?: string
          flagged?: boolean
          id?: string
          last_message_at?: string
          product_id?: string | null
          seller_id?: string
          status?: Database["public"]["Enums"]["conversation_status"]
          store_slug?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversations_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "sellers"
            referencedColumns: ["id"]
          },
        ]
      }
      deliveries: {
        Row: {
          buyer_confirmed_at: string | null
          confirmation_code: string
          created_at: string
          delivered_at: string | null
          id: string
          order_id: string
          proof_photo_url: string | null
          rider_name: string | null
          rider_phone: string | null
          delivery_fee: number | null
          company_id: string | null
          area: string | null
          delivery_address: string | null
          customer_phone: string | null
          commission: number | null
          company_earning: number | null
          declined_company_ids: string[]
          payout_id: string | null
          received_by: string | null
          seller_id: string
          status: string
          tracking_code: string
          updated_at: string
        }
        Insert: {
          buyer_confirmed_at?: string | null
          confirmation_code?: string
          created_at?: string
          delivered_at?: string | null
          id?: string
          order_id: string
          proof_photo_url?: string | null
          rider_name?: string | null
          rider_phone?: string | null
          delivery_fee?: number | null
          company_id?: string | null
          area?: string | null
          delivery_address?: string | null
          customer_phone?: string | null
          commission?: number | null
          company_earning?: number | null
          declined_company_ids?: string[]
          payout_id?: string | null
          received_by?: string | null
          seller_id: string
          status?: string
          tracking_code?: string
          updated_at?: string
        }
        Update: {
          buyer_confirmed_at?: string | null
          confirmation_code?: string
          created_at?: string
          delivered_at?: string | null
          id?: string
          order_id?: string
          proof_photo_url?: string | null
          rider_name?: string | null
          rider_phone?: string | null
          delivery_fee?: number | null
          company_id?: string | null
          area?: string | null
          delivery_address?: string | null
          customer_phone?: string | null
          commission?: number | null
          company_earning?: number | null
          declined_company_ids?: string[]
          payout_id?: string | null
          received_by?: string | null
          seller_id?: string
          status?: string
          tracking_code?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "deliveries_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deliveries_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "sellers"
            referencedColumns: ["id"]
          },
        ]
      }
      delivery_events: {
        Row: {
          created_at: string
          created_by: string | null
          delivery_id: string
          id: string
          note: string | null
          status: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          delivery_id: string
          id?: string
          note?: string | null
          status: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          delivery_id?: string
          id?: string
          note?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "delivery_events_delivery_id_fkey"
            columns: ["delivery_id"]
            isOneToOne: false
            referencedRelation: "deliveries"
            referencedColumns: ["id"]
          },
        ]
      }
      ip_blocks: {
        Row: {
          blocked_at: string
          blocked_by: string | null
          id: string
          ip_address: string
          reason: string | null
        }
        Insert: {
          blocked_at?: string
          blocked_by?: string | null
          id?: string
          ip_address: string
          reason?: string | null
        }
        Update: {
          blocked_at?: string
          blocked_by?: string | null
          id?: string
          ip_address?: string
          reason?: string | null
        }
        Relationships: []
      }
      messages: {
        Row: {
          content: string
          conversation_id: string
          created_at: string
          id: string
          is_read: boolean
          message_type: Database["public"]["Enums"]["message_type"]
          negotiation_id: string | null
          offer_amount: number | null
          offer_status: Database["public"]["Enums"]["offer_status"] | null
          product_id: string | null
          sender_id: string | null
          sender_role: string
        }
        Insert: {
          content?: string
          conversation_id: string
          created_at?: string
          id?: string
          is_read?: boolean
          message_type?: Database["public"]["Enums"]["message_type"]
          negotiation_id?: string | null
          offer_amount?: number | null
          offer_status?: Database["public"]["Enums"]["offer_status"] | null
          product_id?: string | null
          sender_id?: string | null
          sender_role: string
        }
        Update: {
          content?: string
          conversation_id?: string
          created_at?: string
          id?: string
          is_read?: boolean
          message_type?: Database["public"]["Enums"]["message_type"]
          negotiation_id?: string | null
          offer_amount?: number | null
          offer_status?: Database["public"]["Enums"]["offer_status"] | null
          product_id?: string | null
          sender_id?: string | null
          sender_role?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      negotiated_prices: {
        Row: {
          conversation_id: string
          created_at: string
          customer_id: string
          expires_at: string
          id: string
          negotiated_price: number
          original_price: number
          product_id: string
          seller_id: string
          status: Database["public"]["Enums"]["offer_status"]
          updated_at: string
        }
        Insert: {
          conversation_id: string
          created_at?: string
          customer_id: string
          expires_at?: string
          id?: string
          negotiated_price: number
          original_price: number
          product_id: string
          seller_id: string
          status?: Database["public"]["Enums"]["offer_status"]
          updated_at?: string
        }
        Update: {
          conversation_id?: string
          created_at?: string
          customer_id?: string
          expires_at?: string
          id?: string
          negotiated_price?: number
          original_price?: number
          product_id?: string
          seller_id?: string
          status?: Database["public"]["Enums"]["offer_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "negotiated_prices_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "negotiated_prices_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "negotiated_prices_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "sellers"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string
          created_at: string
          id: string
          is_read: boolean
          title: string
          type: string
          url: string | null
          user_id: string
        }
        Insert: {
          body: string
          created_at?: string
          id?: string
          is_read?: boolean
          title: string
          type?: string
          url?: string | null
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          is_read?: boolean
          title?: string
          type?: string
          url?: string | null
          user_id?: string
        }
        Relationships: []
      }
      order_items: {
        Row: {
          created_at: string
          fulfilled: boolean
          id: string
          negotiated_price: number | null
          negotiation_id: string | null
          order_id: string
          original_price: number | null
          price_at_purchase: number
          price_reduction: number | null
          product_id: string
          product_name: string
          quantity: number
          seller_id: string
        }
        Insert: {
          created_at?: string
          fulfilled?: boolean
          id?: string
          negotiated_price?: number | null
          negotiation_id?: string | null
          order_id: string
          original_price?: number | null
          price_at_purchase: number
          price_reduction?: number | null
          product_id: string
          product_name: string
          quantity: number
          seller_id: string
        }
        Update: {
          created_at?: string
          fulfilled?: boolean
          id?: string
          negotiated_price?: number | null
          negotiation_id?: string | null
          order_id?: string
          original_price?: number | null
          price_at_purchase?: number
          price_reduction?: number | null
          product_id?: string
          product_name?: string
          quantity?: number
          seller_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_items_negotiation_id_fkey"
            columns: ["negotiation_id"]
            isOneToOne: false
            referencedRelation: "negotiated_prices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "sellers"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          created_at: string
          currency: string
          customer_email: string
          customer_id: string | null
          customer_name: string | null
          id: string
          payment_provider: string | null
          payment_reference: string | null
          status: Database["public"]["Enums"]["order_status"]
          stripe_payment_id: string | null
          total_amount: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          currency?: string
          customer_email: string
          customer_id?: string | null
          customer_name?: string | null
          id?: string
          payment_provider?: string | null
          payment_reference?: string | null
          status?: Database["public"]["Enums"]["order_status"]
          stripe_payment_id?: string | null
          total_amount: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          currency?: string
          customer_email?: string
          customer_id?: string | null
          customer_name?: string | null
          id?: string
          payment_provider?: string | null
          payment_reference?: string | null
          status?: Database["public"]["Enums"]["order_status"]
          stripe_payment_id?: string | null
          total_amount?: number
          updated_at?: string
        }
        Relationships: []
      }
      page_visits: {
        Row: {
          city: string | null
          country: string | null
          country_code: string | null
          id: string
          ip_address: string | null
          latitude: number | null
          longitude: number | null
          page_url: string
          referrer: string | null
          region: string | null
          session_id: string | null
          store_slug: string | null
          user_agent: string | null
          user_id: string | null
          visited_at: string
        }
        Insert: {
          city?: string | null
          country?: string | null
          country_code?: string | null
          id?: string
          ip_address?: string | null
          latitude?: number | null
          longitude?: number | null
          page_url: string
          referrer?: string | null
          region?: string | null
          session_id?: string | null
          store_slug?: string | null
          user_agent?: string | null
          user_id?: string | null
          visited_at?: string
        }
        Update: {
          city?: string | null
          country?: string | null
          country_code?: string | null
          id?: string
          ip_address?: string | null
          latitude?: number | null
          longitude?: number | null
          page_url?: string
          referrer?: string | null
          region?: string | null
          session_id?: string | null
          store_slug?: string | null
          user_agent?: string | null
          user_id?: string | null
          visited_at?: string
        }
        Relationships: []
      }
      product_offer_settings: {
        Row: {
          auto_accept: boolean
          created_at: string
          min_price: number
          product_id: string
          seller_id: string
          updated_at: string
        }
        Insert: {
          auto_accept?: boolean
          created_at?: string
          min_price: number
          product_id: string
          seller_id: string
          updated_at?: string
        }
        Update: {
          auto_accept?: boolean
          created_at?: string
          min_price?: number
          product_id?: string
          seller_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_offer_settings_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: true
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_offer_settings_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "sellers"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          category: string | null
          created_at: string
          description: string | null
          id: string
          images: string[]
          is_active: boolean
          name: string
          price: number
          seller_id: string
          stock: number
          updated_at: string
          variants: Json
        }
        Insert: {
          category?: string | null
          created_at?: string
          description?: string | null
          id?: string
          images?: string[]
          is_active?: boolean
          name: string
          price: number
          seller_id: string
          stock?: number
          updated_at?: string
          variants?: Json
        }
        Update: {
          category?: string | null
          created_at?: string
          description?: string | null
          id?: string
          images?: string[]
          is_active?: boolean
          name?: string
          price?: number
          seller_id?: string
          stock?: number
          updated_at?: string
          variants?: Json
        }
        Relationships: [
          {
            foreignKeyName: "products_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "sellers"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          email: string | null
          full_name: string | null
          id: string
          ip_city: string | null
          ip_country: string | null
          ip_region: string | null
          is_blocked: boolean
          last_active_at: string | null
          referral_store_slug: string | null
          updated_at: string
          whatsapp_number: string | null
        }
        Insert: {
          created_at?: string
          email?: string | null
          full_name?: string | null
          id: string
          ip_city?: string | null
          ip_country?: string | null
          ip_region?: string | null
          is_blocked?: boolean
          last_active_at?: string | null
          referral_store_slug?: string | null
          updated_at?: string
          whatsapp_number?: string | null
        }
        Update: {
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          ip_city?: string | null
          ip_country?: string | null
          ip_region?: string | null
          is_blocked?: boolean
          last_active_at?: string | null
          referral_store_slug?: string | null
          updated_at?: string
          whatsapp_number?: string | null
        }
        Relationships: []
      }
      reports: {
        Row: {
          admin_note: string | null
          conversation_id: string | null
          created_at: string
          details: string | null
          id: string
          order_id: string | null
          reason: string
          reporter_id: string
          seller_id: string | null
          status: string
          updated_at: string
        }
        Insert: {
          admin_note?: string | null
          conversation_id?: string | null
          created_at?: string
          details?: string | null
          id?: string
          order_id?: string | null
          reason: string
          reporter_id: string
          seller_id?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          admin_note?: string | null
          conversation_id?: string | null
          created_at?: string
          details?: string | null
          id?: string
          order_id?: string | null
          reason?: string
          reporter_id?: string
          seller_id?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "reports_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "sellers"
            referencedColumns: ["id"]
          },
        ]
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          p256dh: string
          role_tag: string | null
          session_id: string | null
          updated_at: string
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          p256dh: string
          role_tag?: string | null
          session_id?: string | null
          updated_at?: string
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          p256dh?: string
          role_tag?: string | null
          session_id?: string | null
          updated_at?: string
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      subscription_payments: {
        Row: {
          amount: number
          id: string
          paid_at: string
          period_end: string
          period_start: string
          plan: string
          reference: string
          seller_id: string
        }
        Insert: {
          amount: number
          id?: string
          paid_at?: string
          period_end: string
          period_start: string
          plan: string
          reference: string
          seller_id: string
        }
        Update: {
          amount?: number
          id?: string
          paid_at?: string
          period_end?: string
          period_start?: string
          plan?: string
          reference?: string
          seller_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscription_payments_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "sellers"
            referencedColumns: ["id"]
          },
        ]
      }
      seller_category_edits: {
        Row: {
          categories: string[]
          created_at: string
          id: string
          seller_id: string
          source: string
        }
        Insert: {
          categories?: string[]
          created_at?: string
          id?: string
          seller_id: string
          source?: string
        }
        Update: {
          categories?: string[]
          created_at?: string
          id?: string
          seller_id?: string
          source?: string
        }
        Relationships: [
          {
            foreignKeyName: "seller_category_edits_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "sellers"
            referencedColumns: ["id"]
          },
        ]
      }
      sellers: {
        Row: {
          banner_url: string | null
          business_name: string
          categories: string[]
          category: string | null
          created_at: string
          description: string | null
          id: string
          is_featured: boolean
          logo_url: string | null
          rank: number
          slug: string
          status: Database["public"]["Enums"]["seller_status"]
          subscription_period_end: string | null
          subscription_plan: string | null
          subscription_status: string
          theme_id: string | null
          total_orders: number
          trial_ends_at: string | null
          total_revenue: number
          updated_at: string
          user_id: string
          whatsapp_number: string | null
        }
        Insert: {
          banner_url?: string | null
          business_name: string
          categories?: string[]
          category?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_featured?: boolean
          logo_url?: string | null
          rank?: number
          slug: string
          status?: Database["public"]["Enums"]["seller_status"]
          subscription_period_end?: string | null
          subscription_plan?: string | null
          subscription_status?: string
          theme_id?: string | null
          total_orders?: number
          trial_ends_at?: string | null
          total_revenue?: number
          updated_at?: string
          user_id: string
          whatsapp_number?: string | null
        }
        Update: {
          banner_url?: string | null
          business_name?: string
          categories?: string[]
          category?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_featured?: boolean
          logo_url?: string | null
          rank?: number
          slug?: string
          status?: Database["public"]["Enums"]["seller_status"]
          subscription_period_end?: string | null
          subscription_plan?: string | null
          subscription_status?: string
          theme_id?: string | null
          total_orders?: number
          trial_ends_at?: string | null
          total_revenue?: number
          updated_at?: string
          user_id?: string
          whatsapp_number?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sellers_theme_id_fkey"
            columns: ["theme_id"]
            isOneToOne: false
            referencedRelation: "themes"
            referencedColumns: ["id"]
          },
        ]
      }
      store_visits: {
        Row: {
          id: string
          seller_id: string
          source: Database["public"]["Enums"]["visit_source"]
          visited_at: string
        }
        Insert: {
          id?: string
          seller_id: string
          source?: Database["public"]["Enums"]["visit_source"]
          visited_at?: string
        }
        Update: {
          id?: string
          seller_id?: string
          source?: Database["public"]["Enums"]["visit_source"]
          visited_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_visits_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "sellers"
            referencedColumns: ["id"]
          },
        ]
      }
      themes: {
        Row: {
          created_at: string
          css_config: Json
          id: string
          name: string
          preview_image_url: string | null
          slug: string
        }
        Insert: {
          created_at?: string
          css_config?: Json
          id?: string
          name: string
          preview_image_url?: string | null
          slug: string
        }
        Update: {
          created_at?: string
          css_config?: Json
          id?: string
          name?: string
          preview_image_url?: string | null
          slug?: string
        }
        Relationships: []
      }
      user_journeys: {
        Row: {
          created_at: string
          from_page: string | null
          from_store_slug: string | null
          id: string
          session_id: string | null
          to_page: string | null
          to_store_slug: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string
          from_page?: string | null
          from_store_slug?: string | null
          id?: string
          session_id?: string | null
          to_page?: string | null
          to_store_slug?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          from_page?: string | null
          from_store_slug?: string | null
          id?: string
          session_id?: string | null
          to_page?: string | null
          to_store_slug?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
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

      logistics_companies: {
        Row: { id: string; user_id: string; name: string; phone: string; areas: string[]; approved: boolean; active: boolean; created_at: string; updated_at: string }
        Insert: { id?: string; user_id: string; name: string; phone: string; areas?: string[]; approved?: boolean; active?: boolean; created_at?: string; updated_at?: string }
        Update: { id?: string; user_id?: string; name?: string; phone?: string; areas?: string[]; approved?: boolean; active?: boolean; created_at?: string; updated_at?: string }
        Relationships: []
      }
      logistics_fees: {
        Row: { id: string; company_id: string; area: string; fee: number; created_at: string }
        Insert: { id?: string; company_id: string; area: string; fee: number; created_at?: string }
        Update: { id?: string; company_id?: string; area?: string; fee?: number; created_at?: string }
        Relationships: []
      }
      logistics_payouts: {
        Row: { id: string; company_id: string; amount: number; period_start: string; period_end: string; status: string; created_at: string; paid_at: string | null }
        Insert: { id?: string; company_id: string; amount: number; period_start: string; period_end: string; status?: string; created_at?: string; paid_at?: string | null }
        Update: { id?: string; company_id?: string; amount?: number; period_start?: string; period_end?: string; status?: string; created_at?: string; paid_at?: string | null }
        Relationships: []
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
    }
    Enums: {
      app_role: "customer" | "seller" | "admin"
      conversation_status:
        | "active"
        | "negotiating"
        | "price_agreed"
        | "closed"
        | "resolved"
      message_type: "text" | "offer" | "system"
      offer_status: "pending" | "accepted" | "declined" | "expired"
      order_status: "pending" | "paid" | "fulfilled" | "cancelled"
      seller_status: "pending" | "approved" | "suspended"
      visit_source: "direct" | "whatsapp" | "search"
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
      app_role: ["customer", "seller", "admin"],
      conversation_status: [
        "active",
        "negotiating",
        "price_agreed",
        "closed",
        "resolved",
      ],
      message_type: ["text", "offer", "system"],
      offer_status: ["pending", "accepted", "declined", "expired"],
      order_status: ["pending", "paid", "fulfilled", "cancelled"],
      seller_status: ["pending", "approved", "suspended"],
      visit_source: ["direct", "whatsapp", "search"],
    },
  },
} as const
