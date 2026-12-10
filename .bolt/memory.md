# Project memory

## Product intent & audience

- **LA CHIC STORE** — French-language fashion e-commerce storefront (boutique de mode) with an admin area; likely North/West African market (WhatsApp-first ordering, city/address checkout, boutique physique with Maps link).
- Sales flow is conversational commerce: no payment gateway — cart collects name, phone, city, address, then opens WhatsApp with a formatted message.
- Admin (`/admin`) manages products (CRUD, duplicate, multi-photo upload with main-image pick), categories, and store settings (WhatsApp number, announcement, social links).
- Actively migrating persistence to a Supabase project named **chicstore** (env vars `VITE_SUPABASE_URL`/`VITE_SUPABASE_ANON_KEY` already set; DB currently empty).

## Brand personality & voice

- Elegant, chic, feminine fashion tone; French UI throughout.
- Trust via social proof (Instagram-style gallery, "19.2K" followers) and honest disclosures (demo products marked fictitious; data-location transparency).

## Visual design & UX direction

- Vite + React + Tailwind, lucide-react icons; framer-motion used for hero/animations — preserve imports when editing animated components.
- Homepage: 3D hero (floating fashion shapes reacting to mouse, static mobile fallback), animated announcement bar, collections, new arrivals, best sellers, brand story, Instagram gallery, WhatsApp contact section.
- Boutique: search, category filters, price/name sorting, in-stock filter. Product pages: gallery, size/color pickers, stock indicators, dual CTAs (add to cart + buy via WhatsApp).
- Cart as slide-in drawer with checkout fields → WhatsApp message. About/Contact with real address, Maps link, socials.
- Admin uses a `Section` component (`Section.tsx`) with a conditional-hook pattern to be careful about. `Img.tsx` handles arbitrary image URLs (backward-compatible with `idb:` refs and remote URLs).

## Decisions, constraints & rationale

- **Current storage (pre-Supabase)**: products/categories via `CatalogContext` (localStorage keys `lachicstore.products.v1`, `.categories.v1`), settings via `SettingsContext`, images as Blobs in IndexedDB (`src/lib/imageDB.ts`, `idb:` refs), hardcoded admin creds in `src/lib/config.ts` with session flag in `AuthContext`. `@supabase/supabase-js` is in `package.json` but unused. No stored orders — WhatsApp flow only.
- **Approved-pending plan** (report delivered, awaiting user approval; strict rules forbid changes until then):
  - Tables: `categories`, `products` (uuid PKs, slug unique, FK category, `sizes`/`colors` text[], `images` text[], flags featured/new_arrival/published), `orders` (customer fields, items jsonb, status 'pending'), `store_settings` (single row).
  - Storage: public-read `product-images` bucket replacing IndexedDB.
  - Auth: Supabase email/password replacing hardcoded creds; RLS = anon SELECT for storefront, authenticated owner-only writes. Owner account must be created at switchover or admin writes fail.
  - One-time "push catalog to Supabase" admin action for existing local data; JSON export retained as backup; no deletion of existing data.
  - Files to touch: `src/lib/supabase.ts` (new), `types.ts`, `CatalogContext`, `SettingsContext`, `AuthContext`/`AdminLoginPage`/`AdminLayout`, `AdminProductFormPage`, `AdminCategoriesPage`, cart drawer (persist order row, WhatsApp UX unchanged).
- Build must pass type checking, linting, and production build with zero errors; lint issues (unused imports/vars, conditional hooks) have bitten before.
- Old browser-only password protection was accepted for prototype but is being replaced by Supabase Auth; localStorage data never auto-uploaded.

## Open questions & assumptions

- User approval of the Supabase migration plan is pending; awaiting go-ahead before any file/DB change.
- Assumes WhatsApp stays the primary ordering channel; `orders` table only records, doesn't replace the flow.
- Assumes owner will provide/accept one Supabase auth email for the admin account.
- Whether localStorage/IndexedDB remain as fallback after migration is undecided (user was offered the option).