/**
 * LA CHIC STORE — Configuration centrale
 * ----------------------------------------
 * MODIFIER LE MOT DE PASSE ADMIN ICI.
 * C'est le seul fichier à changer pour mettre à jour les identifiants.
 *
 * IMPORTANT — SÉCURITÉ :
 * Cette authentification fonctionne entièrement dans le navigateur
 * (localStorage). C'est adapté à un prototype / une démo, PAS à une
 * véritable protection en production : toute personne techniquement
 * compétente peut contourner une protection côté navigateur.
 * Pour un site en production, prévoir une vraie authentification serveur.
 *
 * PERSISTANCE :
 * Les données (produits, catégories, réglages) sont enregistrées dans le
 * navigateur (localStorage / IndexedDB). Elles sont propres à CHAQUE
 * navigateur et CHAQUE appareil : une modification faite ici n'apparaît
 * pas automatiquement chez d'autres visiteurs ou sur un autre appareil.
 * Utilisez l'export/import JSON dans l'admin pour transférer le catalogue.
 */
export const ADMIN_CONFIG = {
  username: 'admin',
  password: 'ChicStore@2026',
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
