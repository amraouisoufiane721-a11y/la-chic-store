import { BRAND } from './config';
import type { CartItem } from './types';

export function formatPrice(value: number): string {
  return `${value.toLocaleString('fr-MA')} DH`;
}

export function slugify(text: string): string {
  const base = text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  return base || 'produit';
}

export function effectivePrice(price: number, discountPrice?: number | null): number {
  return discountPrice && discountPrice > 0 && discountPrice < price ? discountPrice : price;
}

export function discountPercent(price: number, discountPrice?: number | null): number | null {
  if (!discountPrice || discountPrice <= 0 || discountPrice >= price) return null;
  return Math.round(((price - discountPrice) / price) * 100);
}

export interface OrderCustomerInfo {
  name: string;
  phone: string;
  city: string;
  address: string;
  note?: string;
}

export function buildOrderMessage(
  items: CartItem[],
  customer: OrderCustomerInfo,
  storeName: string = BRAND.name
): string {
  const lines: string[] = [];
  lines.push(`Bonjour ${storeName} ! Je souhaite passer une commande :`);
  lines.push('');
  lines.push('--- MA COMMANDE ---');
  items.forEach((item, index) => {
    lines.push(
      `${index + 1}. ${item.name}` +
        (item.size ? ` | Taille : ${item.size}` : '') +
        (item.color ? ` | Couleur : ${item.color}` : '') +
        ` | Quantité : ${item.quantity}` +
        ` | Prix : ${formatPrice(item.price * item.quantity)}`
    );
  });
  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  lines.push('');
  lines.push(`TOTAL : ${formatPrice(total)}`);
  lines.push('');
  lines.push('--- MES INFOS ---');
  lines.push(`Nom : ${customer.name}`);
  lines.push(`Téléphone : ${customer.phone}`);
  lines.push(`Ville : ${customer.city}`);
  lines.push(`Adresse de livraison : ${customer.address}`);
  if (customer.note && customer.note.trim()) {
    lines.push(`Note : ${customer.note.trim()}`);
  }
  lines.push('');
  lines.push('Merci de me confirmer la disponibilité et les frais de livraison. ');
  return lines.join('\n');
}

export function openWhatsApp(number: string, message: string): void {
  const clean = number.replace(/[^0-9]/g, '');
  const url = `https://wa.me/${clean}?text=${encodeURIComponent(message)}`;
  window.open(url, '_blank', 'noopener,noreferrer');
}

export function simpleWhatsAppLink(number: string, message?: string): string {
  const clean = number.replace(/[^0-9]/g, '');
  const base = `https://wa.me/${clean}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}
