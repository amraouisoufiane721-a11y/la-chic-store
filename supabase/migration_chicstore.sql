-- ============================================================
-- LA CHIC STORE — Complete migration for project fxfgkxmunsbfhyafzkkh
-- Run this ONCE in: Supabase Dashboard → SQL Editor → New query
-- Safe to re-run (idempotent). No destructive operations.
-- ============================================================

-- 1. TABLES ---------------------------------------------------
CREATE TABLE IF NOT EXISTS categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  image_url text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  price numeric(10,2) NOT NULL CHECK (price >= 0),
  discount_price numeric(10,2) CHECK (discount_price IS NULL OR discount_price >= 0),
  description text NOT NULL DEFAULT '',
  category_id uuid REFERENCES categories(id) ON DELETE SET NULL,
  sizes text[] NOT NULL DEFAULT '{}',
  colors text[] NOT NULL DEFAULT '{}',
  stock integer NOT NULL DEFAULT 0 CHECK (stock >= 0),
  images text[] NOT NULL DEFAULT '{}',
  featured boolean NOT NULL DEFAULT false,
  new_arrival boolean NOT NULL DEFAULT false,
  published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_published ON products(published);

CREATE TABLE IF NOT EXISTS orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_name text NOT NULL,
  phone text NOT NULL,
  city text NOT NULL,
  address text NOT NULL,
  note text,
  total numeric(10,2) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id uuid REFERENCES products(id) ON DELETE SET NULL,
  product_name text NOT NULL,
  size text,
  color text,
  quantity integer NOT NULL CHECK (quantity > 0),
  unit_price numeric(10,2) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);

-- Single-row store settings (id forced to 1)
CREATE TABLE IF NOT EXISTS store_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  store_name text NOT NULL DEFAULT 'LA CHIC STORE',
  whatsapp_number text NOT NULL DEFAULT '212615614451',
  instagram_url text NOT NULL DEFAULT 'https://instagram.com/chic.store.style',
  facebook_url text NOT NULL DEFAULT 'https://facebook.com',
  threads_url text NOT NULL DEFAULT 'https://threads.net/chic.store.style',
  instagram_handle text NOT NULL DEFAULT '@chic.store.style',
  address text NOT NULL DEFAULT 'Massira 1, Béni Mellal, Maroc',
  maps_url text NOT NULL DEFAULT 'https://maps.app.goo.gl/3XVgJnMXTtFnQBGU7',
  delivery_info text NOT NULL DEFAULT 'Livraison disponible dans tout le Maroc — paiement à la livraison.',
  announcement_text text NOT NULL DEFAULT 'Livraison dans tout le Maroc — Commandez directement via WhatsApp',
  followers_label text NOT NULL DEFAULT '19.2K',
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO store_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

-- 2. RLS ENABLE ----------------------------------------------
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE store_settings ENABLE ROW LEVEL SECURITY;

-- 3. GRANTS (Data API access) --------------------------------
GRANT SELECT ON categories, products, store_settings TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON categories, products, store_settings TO authenticated;
GRANT INSERT ON orders, order_items TO anon, authenticated;
GRANT SELECT, UPDATE, DELETE ON orders, order_items TO authenticated;

-- 4. POLICIES ------------------------------------------------
-- Catalog is public to read; only the authenticated owner can write.
DROP POLICY IF EXISTS "Public read categories" ON categories;
CREATE POLICY "Public read categories" ON categories FOR SELECT
TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Owner write categories" ON categories;
CREATE POLICY "Owner write categories" ON categories FOR INSERT
TO authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "Owner update categories" ON categories;
CREATE POLICY "Owner update categories" ON categories FOR UPDATE
TO authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "Owner delete categories" ON categories;
CREATE POLICY "Owner delete categories" ON categories FOR DELETE
TO authenticated USING (true);

DROP POLICY IF EXISTS "Public read products" ON products;
CREATE POLICY "Public read products" ON products FOR SELECT
TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Owner insert products" ON products;
CREATE POLICY "Owner insert products" ON products FOR INSERT
TO authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "Owner update products" ON products;
CREATE POLICY "Owner update products" ON products FOR UPDATE
TO authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "Owner delete products" ON products;
CREATE POLICY "Owner delete products" ON products FOR DELETE
TO authenticated USING (true);

-- Orders: any visitor can place one (guest checkout), only owner can read/manage.
DROP POLICY IF EXISTS "Anyone can place order" ON orders;
CREATE POLICY "Anyone can place order" ON orders FOR INSERT
TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "Owner read orders" ON orders;
CREATE POLICY "Owner read orders" ON orders FOR SELECT
TO authenticated USING (true);
DROP POLICY IF EXISTS "Owner update orders" ON orders;
CREATE POLICY "Owner update orders" ON orders FOR UPDATE
TO authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "Owner delete orders" ON orders;
CREATE POLICY "Owner delete orders" ON orders FOR DELETE
TO authenticated USING (true);

DROP POLICY IF EXISTS "Anyone can add order items" ON order_items;
CREATE POLICY "Anyone can add order items" ON order_items FOR INSERT
TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "Owner read order items" ON order_items;
CREATE POLICY "Owner read order items" ON order_items FOR SELECT
TO authenticated USING (true);
DROP POLICY IF EXISTS "Owner update order items" ON order_items;
CREATE POLICY "Owner update order items" ON order_items FOR UPDATE
TO authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "Owner delete order items" ON order_items;
CREATE POLICY "Owner delete order items" ON order_items FOR DELETE
TO authenticated USING (true);

DROP POLICY IF EXISTS "Public read settings" ON store_settings;
CREATE POLICY "Public read settings" ON store_settings FOR SELECT
TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Owner update settings" ON store_settings;
CREATE POLICY "Owner update settings" ON store_settings FOR UPDATE
TO authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "Owner insert settings" ON store_settings;
CREATE POLICY "Owner insert settings" ON store_settings FOR INSERT
TO authenticated WITH CHECK (true);

-- 5. STORAGE: product-images bucket ---------------------------
INSERT INTO storage.buckets (id, name, public)
VALUES ('product-images', 'product-images', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public read product images" ON storage.objects;
CREATE POLICY "Public read product images" ON storage.objects FOR SELECT
TO anon, authenticated
USING (bucket_id = 'product-images');

DROP POLICY IF EXISTS "Owner upload product images" ON storage.objects;
CREATE POLICY "Owner upload product images" ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'product-images');

DROP POLICY IF EXISTS "Owner update product images" ON storage.objects;
CREATE POLICY "Owner update product images" ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'product-images') WITH CHECK (bucket_id = 'product-images');

DROP POLICY IF EXISTS "Owner delete product images" ON storage.objects;
CREATE POLICY "Owner delete product images" ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'product-images');

-- 6. AUTOMATIC updated_at on products ------------------------
CREATE OR REPLACE FUNCTION set_updated_at() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_products_updated_at ON products;
CREATE TRIGGER trg_products_updated_at
BEFORE UPDATE ON products
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ============================================================
-- AFTER RUNNING THIS: create your admin account in
-- Supabase Dashboard → Authentication → Users → Add user
-- (email + password, "Auto Confirm User" ON). Then log in
-- at /admin/login with that email.
-- ============================================================
