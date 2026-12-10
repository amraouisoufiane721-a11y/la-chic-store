import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

if (!url || !key) {
  console.warn(
    '[LA CHIC STORE] Variables VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY manquantes — ' +
      'la boutique fonctionne en mode local (localStorage).'
  );
}

export const isSupabaseConfigured = Boolean(url && key);

export const supabase = createClient(
  url ?? 'https://placeholder.supabase.co',
  key ?? 'placeholder-anon-key',
  { auth: { persistSession: true, autoRefreshToken: true } }
);

export const PRODUCT_IMAGES_BUCKET = 'product-images';
