import { useEffect, useRef, useState } from 'react';
import { Download, RotateCcw, Save, Upload } from 'lucide-react';
import { useSettings } from '../../context/SettingsContext';
import { useCatalog } from '../../context/CatalogContext';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { imageToExportData, restoreImageFromExport } from '../../lib/imageDB';
import type { Category, Product } from '../../lib/types';
import { isSupabaseConfigured } from '../../lib/supabase';

interface BackupFile {
  version: 1;
  exportedAt: string;
  products: Product[];
  categories: Category[];
  images: { ref: string; base64: string | null }[];
}

export function AdminSettingsPage() {
  const { settings, updateSettings, resetSettings } = useSettings();
  const { products, categories, importCatalog, resetToDemo, logActivity } = useCatalog();
  const [saved, setSaved] = useState(false);
  const [confirmReset, setConfirmReset] = useState<'demo' | 'settings' | null>(null);
  const [importError, setImportError] = useState('');
  const [importOk, setImportOk] = useState('');
  const importRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    document.title = 'Réglages — Admin LA CHIC STORE';
  }, []);

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(true);
    logActivity('Réglages de la boutique mis à jour');
    setTimeout(() => setSaved(false), 2500);
  };

  const exportJson = async () => {
    const images = [];
    const refs = new Set<string>();
    products.forEach((p) => p.images.forEach((r) => refs.add(r)));
    categories.forEach((c) => c.image && refs.add(c.image));
    for (const ref of refs) {
      images.push(await imageToExportData(ref));
    }
    const backup: BackupFile = {
      version: 1,
      exportedAt: new Date().toISOString(),
      products,
      categories,
      images,
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `la-chic-store-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    logActivity('Sauvegarde JSON exportée');
  };

  const importJson = async (file: File | undefined) => {
    if (!file) return;
    setImportError('');
    setImportOk('');
    try {
      const text = await file.text();
      const data = JSON.parse(text) as BackupFile;
      if (!data || !Array.isArray(data.products) || !Array.isArray(data.categories)) {
        throw new Error('format');
      }
      // Restore embedded images into IndexedDB and remap refs.
      const refMap = new Map<string, string>();
      if (Array.isArray(data.images)) {
        for (const img of data.images) {
          if (img.ref.startsWith('idb:') && img.base64) {
            try {
              const newRef = await restoreImageFromExport(img.ref.slice(4), img.base64);
              refMap.set(img.ref, newRef);
            } catch {
              /* skip broken image */
            }
          }
        }
      }
      const mapImages = (list: string[]) =>
        list.map((r) => (r.startsWith('idb:') && refMap.has(r) ? refMap.get(r)! : r));
      const mappedProducts = data.products.map((p) => ({ ...p, images: mapImages(p.images ?? []) }));
      const mappedCategories = data.categories.map((c) => ({
        ...c,
        image: c.image && c.image.startsWith('idb:') && refMap.has(c.image) ? refMap.get(c.image) : c.image,
      }));
      const result = await importCatalog(mappedProducts, mappedCategories);
      if (result.ok && result.data) {
        setImportOk(
          `Catalogue enregistré en base : ${result.data.products} produit(s), ${result.data.categories} catégorie(s).` +
            (result.data.unlinkedProducts > 0
              ? ` Attention : ${result.data.unlinkedProducts} produit(s) sans catégorie reconnue.`
              : '')
        );
      } else if (!result.ok) {
        setImportError(result.error);
      }
    } catch {
      setImportError('Fichier de sauvegarde invalide ou corrompu. Vérifiez le format JSON.');
    }
    if (importRef.current) importRef.current.value = '';
  };

  return (
    <div className="max-w-3xl">
      <h1 className="heading-serif text-3xl text-ink">Réglages de la boutique</h1>
      <p className="mt-1 text-sm text-ink-muted">
        Ces informations apparaissent sur l'ensemble du site public.
      </p>

      <form onSubmit={save} className="mt-8 space-y-6">
        <section className="space-y-5 border border-ink/10 bg-white p-6">
          <h2 className="font-display text-sm font-bold uppercase tracking-widest text-ink">Identité</h2>
          <SettingField label="Nom de la boutique" value={settings.storeName} onChange={(v) => updateSettings({ storeName: v })} />
          <SettingField label="Texte de la barre d'annonce" value={settings.announcementText} onChange={(v) => updateSettings({ announcementText: v })} />
          <SettingField label="Informations de livraison" value={settings.deliveryInfo} onChange={(v) => updateSettings({ deliveryInfo: v })} />
        </section>

        <section className="space-y-5 border border-ink/10 bg-white p-6">
          <h2 className="font-display text-sm font-bold uppercase tracking-widest text-ink">Contact & réseaux</h2>
          <SettingField label="Numéro WhatsApp (format international sans +)" value={settings.whatsappNumber} onChange={(v) => updateSettings({ whatsappNumber: v.replace(/[^0-9]/g, '') })} placeholder="212615614451" />
          <div className="grid gap-5 sm:grid-cols-2">
            <SettingField label="Lien Instagram" value={settings.instagramUrl} onChange={(v) => updateSettings({ instagramUrl: v })} />
            <SettingField label="Pseudo Instagram" value={settings.instagramHandle} onChange={(v) => updateSettings({ instagramHandle: v })} />
            <SettingField label="Lien Facebook" value={settings.facebookUrl} onChange={(v) => updateSettings({ facebookUrl: v })} />
            <SettingField label="Lien Threads" value={settings.threadsUrl} onChange={(v) => updateSettings({ threadsUrl: v })} />
          </div>
          <SettingField label="Adresse de la boutique" value={settings.address} onChange={(v) => updateSettings({ address: v })} />
          <SettingField label="Lien Google Maps" value={settings.mapsUrl} onChange={(v) => updateSettings({ mapsUrl: v })} />
        </section>

        <div className="flex items-center gap-4">
          <button
            type="submit"
            className="flex items-center gap-2 bg-ink px-8 py-3.5 font-display text-sm font-bold uppercase tracking-widest text-ivory transition hover:bg-ink-soft"
          >
            <Save size={16} />
            Enregistrer
          </button>
          {saved && <span className="text-sm font-semibold text-success">Réglages enregistrés ✓</span>}
        </div>
      </form>

      {/* Backup */}
      <section className="mt-10 border border-ink/10 bg-white p-6">
        <h2 className="font-display text-sm font-bold uppercase tracking-widest text-ink">
          Sauvegarde & restauration
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-ink-muted">
          Vos données sont stockées dans ce navigateur uniquement. Exportez régulièrement une
          sauvegarde JSON : elle contient produits, catégories et images importées, et peut être
          restaurée sur un autre appareil.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <button
            onClick={exportJson}
            className="flex items-center gap-2 bg-gold px-6 py-3 text-[12px] font-bold uppercase tracking-widest text-ink-deep transition hover:bg-gold-dark"
          >
            <Download size={15} />
            Exporter la sauvegarde JSON
          </button>
          <button
            onClick={() => importRef.current?.click()}
            className="flex items-center gap-2 border border-ink/20 px-6 py-3 text-[12px] font-bold uppercase tracking-widest text-ink transition hover:border-gold"
          >
            <Upload size={15} />
            Restaurer une sauvegarde
          </button>
          <input
            ref={importRef}
            type="file"
            accept="application/json"
            hidden
            onChange={(e) => importJson(e.target.files?.[0])}
          />
        </div>
        {importError && (
          <p className="mt-4 border border-error/30 bg-error/10 px-4 py-3 text-sm font-semibold text-error" role="alert">
            {importError}
          </p>
        )}
        {importOk && (
          <p className="mt-4 border border-success/30 bg-success/10 px-4 py-3 text-sm font-semibold text-success" role="status">
            {importOk}
          </p>
        )}
      </section>

      {/* Danger zone */}
      <section className="mt-6 border border-error/30 bg-error/5 p-6">
        <h2 className="font-display text-sm font-bold uppercase tracking-widest text-error">Zone sensible</h2>
        <div className="mt-5 flex flex-wrap gap-3">
          <button
            onClick={() => setConfirmReset('demo')}
            className="flex items-center gap-2 border border-error/40 px-5 py-2.5 text-[11px] font-bold uppercase tracking-widest text-error transition hover:bg-error hover:text-ivory"
          >
            <RotateCcw size={14} />
            Réinitialiser le catalogue de démo
          </button>
          <button
            onClick={() => setConfirmReset('settings')}
            className="flex items-center gap-2 border border-error/40 px-5 py-2.5 text-[11px] font-bold uppercase tracking-widest text-error transition hover:bg-error hover:text-ivory"
          >
            <RotateCcw size={14} />
            Réinitialiser les réglages
          </button>
        </div>
        <p className="mt-4 text-xs leading-relaxed text-ink-muted">
          Note : les produits livrés avec la boutique sont des articles de démonstration (photos
          professionnelles d'illustration, quantités fictives). Ils ne représentent pas un
          inventaire réel — remplacez-les par vos vrais produits.
        </p>
      </section>

      <ConfirmDialog
        open={confirmReset !== null}
        title={confirmReset === 'demo' ? 'Réinitialiser le catalogue ?' : 'Réinitialiser les réglages ?'}
        message={
          confirmReset === 'demo'
            ? isSupabaseConfigured
              ? 'Avec la base de données, cette action est désactivée : aucune donnée ne sera modifiée. Pour restaurer, importez une sauvegarde JSON.'
              : 'Tous vos produits et catégories actuels seront remplacés par le catalogue de démonstration. Cette action est irréversible.'
            : 'Les informations de la boutique (nom, WhatsApp, réseaux...) reviendront aux valeurs d\'origine.'
        }
        confirmLabel="Réinitialiser"
        danger
        onConfirm={() => {
          if (confirmReset === 'demo') {
            setImportError('');
            setImportOk('');
            void resetToDemo().then((r) => {
              if (r.ok) setImportOk('Catalogue réinitialisé et enregistré en base.');
              else setImportError(r.error);
            });
          }
          if (confirmReset === 'settings') resetSettings();
          setConfirmReset(null);
        }}
        onCancel={() => setConfirmReset(null)}
      />
    </div>
  );
}

function SettingField({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-widest text-ink-muted">{label}</span>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full border border-ink/15 bg-ivory px-4 py-3 text-sm outline-none transition focus:border-gold focus:ring-2 focus:ring-gold/20"
      />
    </label>
  );
}
