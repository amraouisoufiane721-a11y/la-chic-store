import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { DEFAULT_SETTINGS, STORAGE_KEYS } from '../lib/config';
import { readStorage, writeStorage } from '../lib/storage';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { StoreSettings } from '../lib/types';

interface SettingsContextValue {
  settings: StoreSettings;
  updateSettings: (patch: Partial<StoreSettings>) => void;
  resetSettings: () => void;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

const DB_COLUMNS: (keyof StoreSettings)[] = [
  'storeName',
  'whatsappNumber',
  'instagramUrl',
  'facebookUrl',
  'threadsUrl',
  'instagramHandle',
  'address',
  'mapsUrl',
  'deliveryInfo',
  'announcementText',
  'followersLabel',
];
const DB_NAMES: Record<string, string> = {
  storeName: 'store_name',
  whatsappNumber: 'whatsapp_number',
  instagramUrl: 'instagram_url',
  facebookUrl: 'facebook_url',
  threadsUrl: 'threads_url',
  instagramHandle: 'instagram_handle',
  address: 'address',
  mapsUrl: 'maps_url',
  deliveryInfo: 'delivery_info',
  announcementText: 'announcement_text',
  followersLabel: 'followers_label',
};
const FIELD_NAMES = Object.fromEntries(
  Object.entries(DB_NAMES).map(([k, v]) => [v, k])
) as Record<string, keyof StoreSettings>;

function fromDb(row: Record<string, unknown>): Partial<StoreSettings> {
  const out: Partial<StoreSettings> = {};
  for (const [col, value] of Object.entries(row)) {
    const field = FIELD_NAMES[col];
    if (field && typeof value === 'string') out[field] = value;
  }
  return out;
}

function toDb(patch: Partial<StoreSettings>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const field of DB_COLUMNS) {
    if (patch[field] !== undefined) out[DB_NAMES[field]] = patch[field] as string;
  }
  return out;
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<StoreSettings>(() =>
    readStorage<StoreSettings>(STORAGE_KEYS.settings, { ...DEFAULT_SETTINGS })
  );

  // Load shared settings from Supabase when configured.
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    supabase
      .from('store_settings')
      .select('*')
      .eq('id', 1)
      .maybeSingle()
      .then(({ data }) => {
        if (data) setSettings((prev) => ({ ...prev, ...fromDb(data as Record<string, unknown>) }));
      });
  }, []);

  // Mirror locally always (instant render + offline fallback).
  useEffect(() => {
    writeStorage(STORAGE_KEYS.settings, settings);
  }, [settings]);

  const updateSettings = useCallback((patch: Partial<StoreSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
    if (isSupabaseConfigured) {
      supabase
        .from('store_settings')
        .update(toDb(patch))
        .eq('id', 1)
        .then(({ error }) => {
          if (error) console.warn('[LA CHIC STORE] Sauvegarde des réglages impossible :', error.message);
        });
    }
  }, []);

  const resetSettings = useCallback(() => {
    setSettings({ ...DEFAULT_SETTINGS });
    if (isSupabaseConfigured) {
      supabase.from('store_settings').update(toDb(DEFAULT_SETTINGS)).eq('id', 1);
    }
  }, []);

  return (
    <SettingsContext.Provider value={{ settings, updateSettings, resetSettings }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings(): SettingsContextValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used within SettingsProvider');
  return ctx;
}
