import type { FormEvent } from 'react';
import { useRef, useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ImagePlus, Save, Star, Trash2 } from 'lucide-react';
import { useCatalog } from '../../context/CatalogContext';
import { ImageThumb } from '../../components/admin/ImageThumb';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { saveImage, deleteImage } from '../../lib/imageDB';
import { slugify } from '../../lib/format';
import { isSupabaseConfigured, supabase, PRODUCT_IMAGES_BUCKET } from '../../lib/supabase';

interface FormState {
  name: string;
  price: string;
  discountPrice: string;
  description: string;
  categoryId: string;
  sizes: string;
  colors: string;
  stock: string;
  featured: boolean;
  newArrival: boolean;
  published: boolean;
}

const emptyForm: FormState = {
  name: '',
  price: '',
  discountPrice: '',
  description: '',
  categoryId: '',
  sizes: 'S, M, L, XL',
  colors: 'Noir, Blanc',
  stock: '10',
  featured: false,
  newArrival: true,
  published: true,
};

export function AdminProductFormPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { products, categories, addProduct, updateProduct } = useCatalog();
  const editing = id && id !== 'nouveau' ? products.find((p) => p.id === id) : undefined;

  const [form, setForm] = useState<FormState>(emptyForm);
  const [images, setImages] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [confirmClose, setConfirmClose] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const originalImages = useRef<string[]>([]);

  useEffect(() => {
    document.title = editing ? `Modifier : ${editing.name} — Admin` : 'Nouveau produit — Admin';
  }, [editing]);

  useEffect(() => {
    if (editing) {
      setForm({
        name: editing.name,
        price: String(editing.price),
        discountPrice: editing.discountPrice ? String(editing.discountPrice) : '',
        description: editing.description,
        categoryId: editing.categoryId || (categories[0]?.id ?? ''),
        sizes: editing.sizes.join(', '),
        colors: editing.colors.join(', '),
        stock: String(editing.stock),
        featured: editing.featured,
        newArrival: editing.newArrival,
        published: editing.published,
      });
      setImages(editing.images);
      originalImages.current = [...editing.images];
    } else if (categories.length > 0) {
      setForm((f) => ({ ...f, categoryId: f.categoryId || categories[0].id }));
    }
  }, [editing, categories]);

  const handleUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      const refs: string[] = [];
      for (const file of Array.from(files)) {
        if (!file.type.startsWith('image/')) continue;
        if (isSupabaseConfigured) {
          const ext = file.name.split('.').pop() || 'jpg';
          const path = `products/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
          const { error } = await supabase.storage
            .from(PRODUCT_IMAGES_BUCKET)
            .upload(path, file, { upsert: false });
          if (error) throw error;
          const { data } = supabase.storage.from(PRODUCT_IMAGES_BUCKET).getPublicUrl(path);
          refs.push(data.publicUrl);
        } else {
          refs.push(await saveImage(file));
        }
      }
      setImages((prev) => [...prev, ...refs]);
    } catch {
      setError("Échec de l'upload d'image. Réessayez.");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const removeImage = async (ref: string) => {
    if (window.confirm('Retirer cette image du produit ?')) {
      setImages((prev) => prev.filter((r) => r !== ref));
      if (ref.startsWith('idb:') && !originalImages.current.includes(ref)) {
        await deleteImage(ref);
      } else if (isSupabaseConfigured && ref.includes(`/storage/v1/object/public/${PRODUCT_IMAGES_BUCKET}/`)) {
        const path = ref.split(`/storage/v1/object/public/${PRODUCT_IMAGES_BUCKET}/`)[1];
        if (path) void supabase.storage.from(PRODUCT_IMAGES_BUCKET).remove([path]);
      }
    }
  };

  const setMain = (ref: string) => {
    setImages((prev) => [ref, ...prev.filter((r) => r !== ref)]);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return setError('Le nom du produit est obligatoire.');
    const price = Number(form.price);
    if (!price || price <= 0) return setError('Le prix doit être supérieur à 0.');
    if (!form.categoryId) return setError('Sélectionnez une catégorie.');

    const discount = form.discountPrice ? Number(form.discountPrice) : null;
    if (discount !== null && (Number.isNaN(discount) || discount <= 0 || discount >= price)) {
      return setError('Le prix remisé doit être inférieur au prix normal.');
    }

    const payload = {
      name: form.name.trim(),
      price,
      discountPrice: discount,
      description: form.description.trim(),
      categoryId: form.categoryId,
      sizes: form.sizes.split(',').map((s) => s.trim()).filter(Boolean),
      colors: form.colors.split(',').map((s) => s.trim()).filter(Boolean),
      stock: Math.max(0, Number(form.stock) || 0),
      images,
      featured: form.featured,
      newArrival: form.newArrival,
      published: form.published,
      slug: slugify(form.name),
    };

    const result = editing
      ? await updateProduct(editing.id, payload)
      : await addProduct(payload);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    navigate('/admin/produits');
  };

  const closeCheck = () => {
    if (form.name || form.price || images.length > 0) setConfirmClose(true);
    else navigate('/admin/produits');
  };

  return (
    <div className="max-w-4xl">
      <button
        onClick={closeCheck}
        className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-widest text-ink-muted transition hover:text-ink"
      >
        <ArrowLeft size={15} />
        Retour aux produits
      </button>
      <h1 className="heading-serif mt-4 text-3xl text-ink">
        {editing ? 'Modifier le produit' : 'Nouveau produit'}
      </h1>

      <form onSubmit={submit} className="mt-8 space-y-8" noValidate>
        {/* Images */}
        <section className="border border-ink/10 bg-white p-6">
          <h2 className="font-display text-sm font-bold uppercase tracking-widest text-ink">Images</h2>
          <p className="mt-1 text-xs text-ink-muted">
            La première image est l'image principale. Cliquez sur une image pour la définir comme principale.
          </p>
          <div className="mt-5 grid grid-cols-3 gap-4 sm:grid-cols-4 md:grid-cols-5">
            {images.map((ref, i) => (
              <div key={ref + i} className="group relative aspect-[3/4] overflow-hidden border border-ink/10 bg-beige-light">
                <ImageThumb src={ref} alt={`Image ${i + 1}`} className="h-full w-full object-cover" />
                {i === 0 && (
                  <span className="absolute left-1.5 top-1.5 bg-gold px-2 py-0.5 text-[9px] font-bold uppercase tracking-widest text-ink-deep">
                    Principale
                  </span>
                )}
                <div className="absolute inset-0 flex items-center justify-center gap-2 bg-ink-deep/60 opacity-0 transition group-hover:opacity-100">
                  {i !== 0 && (
                    <button
                      type="button"
                      onClick={() => setMain(ref)}
                      aria-label="Définir comme principale"
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-ivory text-ink"
                    >
                      <Star size={15} />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => removeImage(ref)}
                    aria-label="Supprimer l'image"
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-error text-ivory"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
              className="flex aspect-[3/4] flex-col items-center justify-center gap-2 border-2 border-dashed border-ink/20 text-ink-muted transition hover:border-gold hover:text-gold-dark"
            >
              <ImagePlus size={22} />
              <span className="text-[10px] font-semibold uppercase tracking-widest">
                {uploading ? 'Upload...' : 'Ajouter'}
              </span>
            </button>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            multiple
            hidden
            onChange={(e) => handleUpload(e.target.files)}
          />
        </section>

        {/* Info */}
        <section className="space-y-5 border border-ink/10 bg-white p-6">
          <h2 className="font-display text-sm font-bold uppercase tracking-widest text-ink">Informations</h2>
          <Field label="Nom du produit *" value={form.name} onChange={(v) => setForm({ ...form, name: v })} placeholder="Ex : Hoodie Urban Noir" />
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Prix (MAD) *" value={form.price} onChange={(v) => setForm({ ...form, price: v })} type="number" placeholder="299" />
            <Field label="Prix remisé (optionnel)" value={form.discountPrice} onChange={(v) => setForm({ ...form, discountPrice: v })} type="number" placeholder="249" />
          </div>
          <label className="block">
            <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-widest text-ink-muted">Description</span>
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              rows={4}
              placeholder="Décrivez le produit, ses matières, sa coupe..."
              className="w-full resize-y border border-ink/15 bg-ivory px-4 py-3 text-sm outline-none transition focus:border-gold focus:ring-2 focus:ring-gold/20"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-widest text-ink-muted">Catégorie *</span>
            <select
              value={form.categoryId}
              onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
              className="w-full border border-ink/15 bg-ivory px-4 py-3 text-sm outline-none focus:border-gold"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <div className="grid gap-5 sm:grid-cols-3">
            <Field label="Tailles (séparées par virgule)" value={form.sizes} onChange={(v) => setForm({ ...form, sizes: v })} placeholder="S, M, L" />
            <Field label="Couleurs (séparées par virgule)" value={form.colors} onChange={(v) => setForm({ ...form, colors: v })} placeholder="Noir, Blanc" />
            <Field label="Stock" value={form.stock} onChange={(v) => setForm({ ...form, stock: v })} type="number" placeholder="10" />
          </div>
        </section>

        {/* Flags */}
        <section className="grid gap-4 border border-ink/10 bg-white p-6 sm:grid-cols-3">
          <Toggle
            label="Produit vedette"
            hint="Mis en avant en page d'accueil"
            checked={form.featured}
            onChange={(v) => setForm({ ...form, featured: v })}
          />
          <Toggle
            label="Nouveauté"
            hint="Badge « Nouveau » sur la fiche"
            checked={form.newArrival}
            onChange={(v) => setForm({ ...form, newArrival: v })}
          />
          <Toggle
            label="Publié"
            hint="Visible dans la boutique"
            checked={form.published}
            onChange={(v) => setForm({ ...form, published: v })}
          />
        </section>

        {error && (
          <p className="border border-error/30 bg-error/10 px-4 py-3 text-sm font-semibold text-error" role="alert">
            {error}
          </p>
        )}

        <div className="flex flex-wrap gap-3">
          <button
            type="submit"
            className="flex items-center gap-2 bg-ink px-8 py-3.5 font-display text-sm font-bold uppercase tracking-widest text-ivory transition hover:bg-ink-soft"
          >
            <Save size={16} />
            {editing ? 'Enregistrer les modifications' : 'Créer le produit'}
          </button>
          <button
            type="button"
            onClick={closeCheck}
            className="border border-ink/20 px-8 py-3.5 font-display text-sm font-bold uppercase tracking-widest text-ink transition hover:bg-ink/5"
          >
            Annuler
          </button>
        </div>
      </form>

      <ConfirmDialog
        open={confirmClose}
        title="Quitter sans enregistrer ?"
        message="Les modifications non enregistrées seront perdues."
        confirmLabel="Quitter"
        danger
        onConfirm={() => {
          setConfirmClose(false);
          navigate('/admin/produits');
        }}
        onCancel={() => setConfirmClose(false)}
      />
    </div>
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
      <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-widest text-ink-muted">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full border border-ink/15 bg-ivory px-4 py-3 text-sm outline-none transition focus:border-gold focus:ring-2 focus:ring-gold/20"
      />
    </label>
  );
}

function Toggle({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={`flex flex-col items-start gap-1 border p-4 text-left transition ${
        checked ? 'border-gold bg-gold/10' : 'border-ink/15 hover:border-ink/30'
      }`}
      aria-pressed={checked}
    >
      <span className="font-display text-sm font-bold uppercase tracking-widest text-ink">{label}</span>
      <span className="text-xs text-ink-muted">{hint}</span>
      <span className={`mt-2 h-5 w-9 rounded-full p-1 transition ${checked ? 'bg-gold' : 'bg-ink/20'}`}>
        <span className={`block h-3 w-3 rounded-full bg-white transition-transform ${checked ? 'translate-x-4' : ''}`} />
      </span>
    </button>
  );
}
