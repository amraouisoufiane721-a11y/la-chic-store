# Project memory

## Product intent & audience

- **LA CHIC STORE** — a French-language fashion e-commerce storefront (boutique de mode) with an admin area.
- Audience: French-speaking shoppers, likely North/West African market (WhatsApp-first ordering, city/address checkout, boutique physique with Maps link).
- Sales flow is conversational commerce: no payment gateway — orders are placed by sending a formatted message via WhatsApp after a cart collects name, phone, city, address. Nothing confirmed until the customer sends the message.
- Admin (`/admin`) manages products (CRUD, duplicate, multi-photo upload with main-image pick), categories, and store settings (WhatsApp number, announcement text, social links). JSON export/import backs up the whole catalog.
- Credentials live in one documented file: `src/lib/config.ts` (default login `admin` / `ChicStore@2026`).

## Brand personality & voice

- Elegant, chic, feminine fashion brand tone; French UI throughout.
- Trust-building via social proof (Instagram-style gallery, "19.2K" follower figure), and honest disclosure of limitations (demo products marked as fictitious; browser-only admin protection; data lives in the visitor's browser only).

## Visual design & UX direction

- Vite + React + Tailwind, lucide-react icons; JSX syntax.
- Homepage: 3D hero (floating fashion-inspired shapes reacting to mouse, with static fallback on mobile), animated announcement bar, collections, new arrivals, best sellers, brand story, Instagram-style gallery, WhatsApp contact section.
- Boutique: search, category filters, price/name sorting, in-stock filter.
- Product pages: image gallery, size/color pickers, stock indicators, dual CTAs ("add to cart" + "buy via WhatsApp").
- Cart as a slide-in drawer gathering checkout fields, then opens WhatsApp with a pre-formatted order message.
- About & Contact pages include real address, Maps link, social links.
- framer-motion is in use (hero/animations) — keep the import when editing animated components.
- Admin UI uses a `Section` component (`Section.tsx`) with a conditional-hook pattern to be careful about.

## Decisions, constraints & rationale

- Password protection is browser-only — accepted for prototype; explicitly not production security.
- Data persistence is browser-local only (no backend); JSON backup/export is the supported path for moving the catalog across devices.
- Demo products (stock photos, fictitious quantities) are clearly labeled and meant to be replaced.
- Build must pass type checking, linting, and production build with zero errors; lint issues (unused imports/vars, conditional hooks) have bitten before — verify imports after edits.

## Open questions & assumptions

- Assumes WhatsApp is the desired primary ordering channel; no payment integration requested yet.
- Whether real hosting with shared data / real auth will be needed later (current local-only storage is a stated limitation).
- Store credentials and WhatsApp number in `src/lib/config.ts` may need updating for production.