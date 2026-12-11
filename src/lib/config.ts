/**
 * LA CHIC STORE — Configuration centrale
 * ----------------------------------------
 * Identifiants admin du MODE LOCAL uniquement (sans Supabase).
 * Le mot de passe n'est PAS écrit dans le code : il vient de la variable
 * d'environnement VITE_LOCAL_ADMIN_PASSWORD (fichier .env.local en développement).
 * En production (Supabase configuré), cette variable n'est pas utilisée.
 *
 * PERSISTANCE :
 * Avec Supabase, le catalogue et les réglages sont stockés dans la base.
 * En mode local, les données restent dans le navigateur (localStorage / IndexedDB).
 */
export const ADMIN_CONFIG = {
  username: 'admin',
  password: (import.meta.env.VITE_LOCAL_ADMIN_PASSWORD as string | undefined) ?? '',
};

export const BRAND = {
  name: 'LA CHIC STORE',
  tagline: 'Mode masculine moderne — Béni Mellal',
  city: 'Béni Mellal',
  address: 'Massira 1, Béni Mellal, Maroc',
  whatsappNumber: '212615614451',
  whatsappDisplay: '+212 6 15 61 44 51',
  instagramHandle: '@chic.store.style',
  instagramUrl: 'https://instagram.com/chic.store.style',
  facebookUrl: 'https://facebook.com',
  threadsUrl: 'https://threads.net/chic.store.style',
  mapsUrl: 'https://maps.app.goo.gl/3XVgJnMXTtFnQBGU7',
  followersLabel: '19.2K',
  deliveryInfo:
    'Livraison disponible dans tout le Maroc — paiement à la livraison.',
  currency: 'MAD',
};

export const DEFAULT_SETTINGS = {
  storeName: BRAND.name,
  whatsappNumber: BRAND.whatsappNumber,
  instagramUrl: BRAND.instagramUrl,
  facebookUrl: BRAND.facebookUrl,
  threadsUrl: BRAND.threadsUrl,
  instagramHandle: BRAND.instagramHandle,
  address: BRAND.address,
  mapsUrl: BRAND.mapsUrl,
  deliveryInfo: BRAND.deliveryInfo,
  announcementText:
    'Livraison dans tout le Maroc — Commandez directement via WhatsApp',
  followersLabel: BRAND.followersLabel,
};

export const STORAGE_KEYS = {
  settings: 'lachicstore.settings.v1',
  products: 'lachicstore.products.v1',
  categories: 'lachicstore.categories.v1',
  cart: 'lachicstore.cart.v1',
  activity: 'lachicstore.activity.v1',
  session: 'lachicstore.session.v1',
};
