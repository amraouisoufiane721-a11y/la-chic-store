import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Minus, Plus, ShoppingBag, Trash2, X, MessageCircle, AlertCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { useSettings } from '../../context/SettingsContext';
import { buildOrderMessage, formatPrice, openWhatsApp } from '../../lib/format';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import { Img } from '../ui/Img';
import { Button } from '../ui/Button';

export function CartDrawer() {
  const { items, isOpen, closeCart, updateQuantity, removeItem, subtotal, clearCart } = useCart();
  const { settings } = useSettings();
  const [checkout, setCheckout] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '', city: '', address: '', note: '' });
  const [error, setError] = useState('');

  const submitOrder = async () => {
    if (!form.name.trim() || !form.phone.trim() || !form.city.trim() || !form.address.trim()) {
      setError('Merci de remplir votre nom, téléphone, ville et adresse.');
      return;
    }
    setError('');
    const message = buildOrderMessage(items, form, settings.storeName);
    // Record the order in Supabase (guest insert allowed by RLS); WhatsApp stays the confirmation channel.
    if (isSupabaseConfigured) {
      // Id généré côté client : évite un SELECT après INSERT (non autorisé pour le rôle anon).
      const orderId = crypto.randomUUID();
      const { error: orderError } = await supabase.from('orders').insert({
        id: orderId,
        customer_name: form.name.trim(),
        phone: form.phone.trim(),
        city: form.city.trim(),
        address: form.address.trim(),
        note: form.note.trim() || null,
        total: subtotal,
        status: 'pending',
      });
      if (!orderError) {
        const { error: itemsError } = await supabase.from('order_items').insert(
          items.map((i) => ({
            order_id: orderId,
            product_name: i.name,
            size: i.size || null,
            color: i.color || null,
            quantity: i.quantity,
            unit_price: i.price,
          }))
        );
        if (itemsError) console.warn('[LA CHIC STORE] Articles non enregistrés :', itemsError.message);
      } else {
        console.warn('[LA CHIC STORE] Commande non enregistrée :', orderError.message);
      }
    }
    openWhatsApp(settings.whatsappNumber, message);
    clearCart();
    setCheckout(false);
    closeCart();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[90] bg-ink-deep/50 backdrop-blur-sm"
            onClick={closeCart}
            aria-hidden="true"
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            className="fixed right-0 top-0 z-[95] flex h-full w-full max-w-md flex-col bg-ivory shadow-2xl"
            role="dialog"
            aria-label="Panier"
          >
            <div className="flex items-center justify-between border-b border-ink/10 px-6 py-5">
              <h2 className="heading-serif flex items-center gap-3 text-2xl text-ink">
                <ShoppingBag size={20} />
                Panier
                <span className="text-sm text-ink-muted">
                  ({items.reduce((s, i) => s + i.quantity, 0)})
                </span>
              </h2>
              <button
                onClick={closeCart}
                aria-label="Fermer le panier"
                className="flex h-10 w-10 items-center justify-center rounded-full text-ink transition hover:bg-ink/5"
              >
                <X size={20} />
              </button>
            </div>

            {items.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-5 px-6 text-center">
                <div className="flex h-20 w-20 items-center justify-center rounded-full bg-beige-light">
                  <ShoppingBag size={30} className="text-beige-dark" />
                </div>
                <div>
                  <p className="font-display text-lg font-semibold text-ink">Votre panier est vide</p>
                  <p className="mt-1 text-sm text-ink-muted">
                    Découvrez nos dernières pièces streetwear.
                  </p>
                </div>
                <Link to="/boutique" onClick={closeCart}>
                  <Button variant="dark">Découvrir la collection</Button>
                </Link>
              </div>
            ) : checkout ? (
              <div className="flex-1 overflow-y-auto px-6 py-5">
                <h3 className="font-display text-sm font-bold uppercase tracking-widest text-ink">
                  Vos informations de livraison
                </h3>
                <p className="mt-1 text-xs text-ink-muted">
                  Ces informations seront incluses dans votre message WhatsApp.
                </p>
                <div className="mt-5 space-y-4">
                  <Field
                    label="Nom complet *"
                    value={form.name}
                    onChange={(v) => setForm({ ...form, name: v })}
                    placeholder="Ex : Youssef El Amrani"
                  />
                  <Field
                    label="Téléphone *"
                    value={form.phone}
                    onChange={(v) => setForm({ ...form, phone: v })}
                    placeholder="Ex : 0612345678"
                    type="tel"
                  />
                  <Field
                    label="Ville *"
                    value={form.city}
                    onChange={(v) => setForm({ ...form, city: v })}
                    placeholder="Ex : Béni Mellal"
                  />
                  <Field
                    label="Adresse de livraison *"
                    value={form.address}
                    onChange={(v) => setForm({ ...form, address: v })}
                    placeholder="Quartier, rue, numéro..."
                  />
                  <Field
                    label="Note (optionnel)"
                    value={form.note}
                    onChange={(v) => setForm({ ...form, note: v })}
                    placeholder="Précisions pour la livraison..."
                  />
                </div>
                {error && (
                  <p className="mt-4 flex items-center gap-2 rounded-lg bg-error/10 px-4 py-3 text-xs text-error">
                    <AlertCircle size={14} />
                    {error}
                  </p>
                )}
                <div className="mt-6 space-y-3">
                  <Button
                    variant="dark"
                    size="lg"
                    className="w-full !bg-success hover:!bg-success/90"
                    onClick={submitOrder}
                  >
                    <MessageCircle size={16} />
                    Envoyer la commande sur WhatsApp
                  </Button>
                  <Button variant="outline" size="md" className="w-full" onClick={() => setCheckout(false)}>
                    Retour au panier
                  </Button>
                </div>
                <p className="mt-4 text-center text-[11px] leading-relaxed text-ink-muted">
                  Votre commande sera confirmée uniquement après l'envoi du message WhatsApp.
                </p>
              </div>
            ) : (
              <>
                <div className="flex-1 overflow-y-auto px-6 py-4">
                  <ul className="divide-y divide-ink/8">
                    {items.map((item) => (
                      <li key={`${item.productId}-${item.size}-${item.color}`} className="flex gap-4 py-4">
                        <div className="h-24 w-20 shrink-0 overflow-hidden bg-beige-light">
                          <Img src={item.image} alt={item.name} className="h-full w-full object-cover" />
                        </div>
                        <div className="flex flex-1 flex-col">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="font-display text-sm font-semibold text-ink">{item.name}</p>
                              <p className="mt-0.5 text-xs text-ink-muted">
                                {item.size && `Taille ${item.size}`}
                                {item.size && item.color && ' · '}
                                {item.color}
                              </p>
                            </div>
                            <button
                              onClick={() => removeItem(item.productId, item.size, item.color)}
                              aria-label={`Retirer ${item.name}`}
                              className="p-1 text-ink-muted transition hover:text-error"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                          <div className="mt-auto flex items-center justify-between">
                            <div className="flex items-center border border-ink/15">
                              <button
                                onClick={() => updateQuantity(item.productId, item.size, item.color, item.quantity - 1)}
                                aria-label="Diminuer la quantité"
                                className="flex h-8 w-8 items-center justify-center text-ink transition hover:bg-ink/5"
                              >
                                <Minus size={13} />
                              </button>
                              <span className="w-8 text-center text-sm font-semibold">{item.quantity}</span>
                              <button
                                onClick={() => updateQuantity(item.productId, item.size, item.color, item.quantity + 1)}
                                aria-label="Augmenter la quantité"
                                className="flex h-8 w-8 items-center justify-center text-ink transition hover:bg-ink/5"
                              >
                                <Plus size={13} />
                              </button>
                            </div>
                            <span className="font-display text-sm font-bold text-ink">
                              {formatPrice(item.price * item.quantity)}
                            </span>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="border-t border-ink/10 px-6 py-5">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-ink-muted">Sous-total</span>
                    <span className="font-display text-xl font-black text-ink">{formatPrice(subtotal)}</span>
                  </div>
                  <p className="mt-1 text-xs text-ink-muted">
                    Frais de livraison confirmés via WhatsApp selon votre ville.
                  </p>
                  <div className="mt-5 space-y-3">
                    <Button variant="dark" size="lg" className="w-full" onClick={() => setCheckout(true)}>
                      <MessageCircle size={16} />
                      Commander via WhatsApp
                    </Button>
                    <Button variant="outline" size="md" className="w-full" onClick={clearCart}>
                      Vider le panier
                    </Button>
                  </div>
                </div>
              </>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-widest text-ink-muted">
        {label}
      </span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full border border-ink/15 bg-white px-4 py-3 text-sm text-ink outline-none transition focus:border-gold focus:ring-2 focus:ring-gold/20"
      />
    </label>
  );
}
