import { useEffect, useRef, useState } from 'react';
import { ImagePlus, Pencil, Plus, Tags, Trash2, X } from 'lucide-react';
import { useCatalog } from '../../context/CatalogContext';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { ImageThumb } from '../../components/admin/ImageThumb';
import { saveImage, deleteImage } from '../../lib/imageDB';
import { isSupabaseConfigured, supabase, PRODUCT_IMAGES_BUCKET } from '../../lib/supabase';
import { slugify } from '../../lib/format';
import type { Category } from '../../lib/types';

export function AdminCategoriesPage() {
  const { categories, addCategory, updateCategory, deleteCategory } = useCatalog();
  const [editing, setEditing] = useState<Category | null>(null);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [image, setImage] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [toDelete, setToDelete] = useState<Category | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    document.title = 'Catégories — Admin LA CHIC STORE';
  }, []);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setImage(null);
    setError('');
    setCreating(true);
  };

  const openEdit = (cat: Category) => {
    setCreating(true);
    setEditing(cat);
    setName(cat.name);
    setImage(cat.image ?? null);
    setError('');
  };

  const close = () => {
    setCreating(false);
    setEditing(null);
  };

  const handleUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    if (!file.type.startsWith('image/')) return;
    setUploading(true);
    try {
      if (isSupabaseConfigured) {
        const ext = file.name.split('.').pop() || 'jpg';
        const path = `categories/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const { error: upError } = await supabase.storage
          .from(PRODUCT_IMAGES_BUCKET)
          .upload(path, file, { upsert: false });
        if (upError) throw upError;
        const { data } = supabase.storage.from(PRODUCT_IMAGES_BUCKET).getPublicUrl(path);
        setImage(data.publicUrl);
      } else {
        setImage(await saveImage(file));
      }
    } catch {
      setError("Échec de l'upload d'image.");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setError('Le nom de la catégorie est obligatoire.');
    const result = editing
      ? await updateCategory(editing.id, { name: name.trim(), slug: slugify(name), image: image ?? undefined })
      : await addCategory({ name: name.trim(), image: image ?? undefined });
    if (!result.ok) return setError(result.error);
    close();
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    const result = await deleteCategory(toDelete.id);
    setToDelete(null);
    if (!result.ok) {
      setError(
        result.error ??
          `Impossible : ${result.productCount} produit(s) utilisent encore cette catégorie. Déplacez-les d'abord.`
      );
    }
  };

  return (
    <div className="max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="heading-serif text-3xl text-ink">Catégories</h1>
          <p className="mt-1 text-sm text-ink-muted">{categories.length} collections.</p>
        </div>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 bg-ink px-5 py-3 text-[12px] font-semibold uppercase tracking-widest text-ivory transition hover:bg-ink-soft"
        >
          <Plus size={15} />
          Nouvelle catégorie
        </button>
      </div>

      {error && !creating && (
        <p className="mt-5 border border-error/30 bg-error/10 px-4 py-3 text-sm font-semibold text-error" role="alert">
          {error}
        </p>
      )}

      <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
        {categories.map((cat) => (
          <div key={cat.id} className="group border border-ink/10 bg-white">
            <div className="relative aspect-[4/3] overflow-hidden bg-beige-light">
              <ImageThumb src={cat.image} alt={cat.name} className="h-full w-full object-cover" />
              <div className="absolute inset-0 flex items-center justify-center gap-2 bg-ink-deep/50 opacity-0 transition group-hover:opacity-100">
                <button
                  onClick={() => openEdit(cat)}
                  aria-label={`Modifier ${cat.name}`}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-ivory text-ink"
                >
                  <Pencil size={14} />
                </button>
                <button
                  onClick={() => setToDelete(cat)}
                  aria-label={`Supprimer ${cat.name}`}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-error text-ivory"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
            <div className="p-3.5">
              <p className="truncate font-display text-sm font-bold uppercase tracking-widest text-ink">{cat.name}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Editor panel */}
      {creating && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-ink-deep/60 p-4 backdrop-blur-sm" onClick={close}>
          <form
            onSubmit={submit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-ivory p-8 shadow-2xl"
            noValidate
          >
            <div className="flex items-center justify-between">
              <h2 className="heading-serif flex items-center gap-2 text-2xl text-ink">
                <Tags size={20} />
                {editing ? 'Modifier la catégorie' : 'Nouvelle catégorie'}
              </h2>
              <button type="button" onClick={close} aria-label="Fermer" className="p-1 text-ink-muted hover:text-ink">
                <X size={20} />
              </button>
            </div>

            <label className="mt-6 block">
              <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-widest text-ink-muted">
                Nom de la catégorie *
              </span>
              <input
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setError('');
                }}
                placeholder="Ex : Vestes"
                className="w-full border border-ink/15 bg-white px-4 py-3 text-sm outline-none transition focus:border-gold focus:ring-2 focus:ring-gold/20"
              />
            </label>

            <div className="mt-5">
              <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-widest text-ink-muted">
                Image de la catégorie (optionnel)
              </span>
              <div className="flex items-center gap-4">
                <div className="h-20 w-28 overflow-hidden border border-ink/10 bg-beige-light">
                  <ImageThumb src={image} alt="Aperçu" className="h-full w-full object-cover" />
                </div>
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="flex items-center gap-2 border border-ink/20 px-4 py-2 text-[11px] font-semibold uppercase tracking-widest text-ink transition hover:border-gold"
                  >
                    <ImagePlus size={14} />
                    {uploading ? 'Upload...' : 'Choisir une image'}
                  </button>
                  {image && (
                    <button
                      type="button"
                      onClick={async () => {
                        if (image.startsWith('idb:')) await deleteImage(image);
                        setImage(null);
                      }}
                      className="text-[11px] font-semibold uppercase tracking-widest text-error underline underline-offset-4"
                    >
                      Retirer
                    </button>
                  )}
                </div>
              </div>
              <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => handleUpload(e.target.files)} />
            </div>

            {error && (
              <p className="mt-5 border border-error/30 bg-error/10 px-4 py-3 text-xs font-semibold text-error" role="alert">
                {error}
              </p>
            )}

            <div className="mt-7 flex justify-end gap-3">
              <button
                type="button"
                onClick={close}
                className="border border-ink/20 px-6 py-2.5 text-xs font-bold uppercase tracking-widest text-ink transition hover:bg-ink/5"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="bg-ink px-6 py-2.5 text-xs font-bold uppercase tracking-widest text-ivory transition hover:bg-ink-soft"
              >
                {editing ? 'Enregistrer' : 'Créer'}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={toDelete !== null}
        title="Supprimer cette catégorie ?"
        message={`« ${toDelete?.name} » sera supprimée. Les produits associés ne seront pas supprimés mais devront être reclassés.`}
        confirmLabel="Supprimer"
        danger
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}
