import type { ReactNode } from 'react';
import { useCatalog } from './CatalogContext';
import type { StoreSettings } from '../lib/types';

/**
 * Réglages de la boutique : `settings` est la version publiée (visible par tous),
 * `draft` est le brouillon en cours d'édition dans l'administration.
 */
export interface SettingsView {
  settings: StoreSettings;
  draft: StoreSettings;
  isDirty: boolean;
  updateDraft: (patch: Partial<StoreSettings>) => void;
  saveDraft: () => Promise<string | null>;
  discardDraft: () => void;
  resetDraft: () => void;
}

/** Les réglages sont portés par le catalogue : ce fournisseur est conservé pour la structure. */
export function SettingsProvider({ children }: { children: ReactNode }) {
  return <>{children}</>;
}

export function useSettings(): SettingsView {
  const c = useCatalog();
  return {
    settings: c.settings,
    draft: c.draftSettings ?? c.settings,
    isDirty: c.draftSettings !== null,
    updateDraft: c.updateDraftSettings,
    saveDraft: c.saveDraftSettings,
    discardDraft: c.discardDraftSettings,
    resetDraft: c.resetDraftSettings,
  };
}
