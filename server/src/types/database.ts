/**
 * Hand-written type stubs for the Supabase database schema.
 * Replace this with the auto-generated types from `supabase gen types typescript`
 * once your project is set up.
 */
export type Role = 'super_admin' | 'branch_manager' | 'staff' | 'customer';

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          full_name: string | null;
          phone: string | null;
          role: Role;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['profiles']['Row'], 'created_at' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['profiles']['Insert']>;
      };
      branches: {
        Row: {
          id: string;
          name: string;
          slug: string;
          address: string;
          phone: string | null;
          opens_at: string;
          closes_at: string;
          features: string[];
          image_url: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<
          Database['public']['Tables']['branches']['Row'],
          'id' | 'created_at' | 'updated_at'
        >;
        Update: Partial<Database['public']['Tables']['branches']['Insert']>;
      };
      categories: {
        Row: {
          id: string;
          name: string;
          slug: string;
          description: string | null;
          display_order: number;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['categories']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['categories']['Insert']>;
      };
      products: {
        Row: {
          id: string;
          category_id: string;
          name: string;
          slug: string;
          description: string | null;
          price: number;
          image_url: string | null;
          allergens: string[];
          tags: string[];
          is_vegan: boolean;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<
          Database['public']['Tables']['products']['Row'],
          'id' | 'created_at' | 'updated_at'
        >;
        Update: Partial<Database['public']['Tables']['products']['Insert']>;
      };
      orders: {
        Row: {
          id: string;
          user_id: string;
          branch_id: string;
          type: 'preorder' | 'cake' | 'catering';
          pickup_time: string | null;
          status: string;
          total: number;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<
          Database['public']['Tables']['orders']['Row'],
          'id' | 'created_at' | 'updated_at'
        >;
        Update: Partial<Database['public']['Tables']['orders']['Insert']>;
      };
      contact_messages: {
        Row: { id: string; name: string; email: string; subject: string; message: string; created_at: string };
        Insert: Omit<Database['public']['Tables']['contact_messages']['Row'], 'id' | 'created_at'>;
        Update: never;
      };
      newsletter_subscribers: {
        Row: { id: string; email: string; confirmed: boolean; subscribed_at: string };
        Insert: Pick<Database['public']['Tables']['newsletter_subscribers']['Row'], 'email'>;
        Update: never;
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: { role: Role };
  };
}
