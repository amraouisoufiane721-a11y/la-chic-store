# Project memory

## Product intent & audience

- **LA CHIC STORE** — French-language fashion e-commerce storefront (boutique de mode) with an admin area; likely North/West African market (WhatsApp-first ordering, city/address checkout, boutique physique with Maps link).
- Sales flow is conversational commerce: no payment gateway — cart collects name, phone, city, address, then opens WhatsApp with a formatted message.
- Admin (`/admin`, login at `/admin/login`) manages products (CRUD, duplicate, multi-photo upload with main-image pick), categories, and store settings (WhatsApp number, announcement, social links).
- **User has paused development** after a final save/sync request; no new features or migrations going forward unless re-engaged.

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

- **Supabase migration was implemented** (past the earlier approved-pending state): `supabase/migration_chicstore.sql` (tables, RLS, `product-images` bucket), `src/lib/supabase.ts`, Supabase Auth replacing hardcoded creds as primary login, order rows persisted alongside the WhatsApp flow. Type check, lint, and production build pass; end-to-end Supabase behavior (persistence, auth, RLS, storage) remains **configured-but-unverified**.
- **Env vars point to the wrong/empty Supabase project** — cause of a "table not found" preview error. User must set `VITE_SUPABASE_URL`/`VITE_SUPABASE_ANON_KEY` to the **chicstore** project, run the migration SQL, and create the Supabase admin user (Dashboard → Authentication → Add user, Auto Confirm ON).
- **Hardcoded fallback creds in `src/lib/config.ts`** (`ADMIN_CONFIG`: username `admin`, password `<redacted: VITE_LOCAL_ADMIN_PASSWORD>`) — plain-text in source; user was warned not to publish them and to change before real use. Supabase auth email/password is the real credential set; user creates it themselves (none invented).
- Legacy fallback layer still exists: `CatalogContext` (localStorage `lachicstore.products.v1`/`.categories.v1`), `SettingsContext`, IndexedDB image Blobs (`src/lib/imageDB.ts`, `idb:` refs), `AuthContext` session flag. Keeping localStorage/IndexedDB as fallback was left as the user's choice.
- **GitHub sync to `amraouisoufiane721-a11y/la-chic-store` was NOT possible from the workspace** (no git/push capability). User was given manual steps: export ZIP / Bolt export-to-GitHub, then `git init` → `git remote add origin …` → `commit` → `push -u origin main`. No commit hash exists from this workspace; no secrets committed. Deploy target: Vercel with the same two Supabase env vars.
- Build must pass type checking, linting, and production build with zero errors; lint issues (unused imports/vars, conditional hooks) have bitten before.

## Open questions & assumptions

- Did the user complete the manual GitHub push, run the migration SQL, and rotate env vars / create the Supabase admin user? Unverified.
- Assumes WhatsApp stays the primary ordering channel; `orders` table only records, doesn't replace the flow.
- Whether localStorage/IndexedDB remain as fallback after migration is undecided.
- Hardcoded fallback credentials still in source — removal or change pending user action before any public repo/deploy.