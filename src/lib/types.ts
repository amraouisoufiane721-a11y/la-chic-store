export interface Product {
  id: string;
  name: string;
  slug: string;
  price: number;
  discountPrice?: number | null;
  description: string;
  categoryId: string;
  sizes: string[];
  colors: string[];
  stock: number;
  images: string[];
  featured: boolean;
  newArrival: boolean;
  published: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  image?: string;
}

export interface CartItem {
  productId: string;
  name: string;
  price: number;
  image: string | null;
  size: string;
  color: string;
  quantity: number;
}

export interface StoreSettings {
  storeName: string;
  whatsappNumber: string;
  instagramUrl: string;
  facebookUrl: string;
  threadsUrl: string;
  instagramHandle: string;
  address: string;
  mapsUrl: string;
  deliveryInfo: string;
  announcementText: string;
  followersLabel: string;
}

export interface AdminConfig {
  username: string;
  password: string;
}

export interface ActivityEntry {
  id: string;
  label: string;
  timestamp: string;
}
