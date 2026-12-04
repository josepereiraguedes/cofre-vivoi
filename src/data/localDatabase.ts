import { AppState } from '../types';
import {
  INITIAL_APP_STATE,
  LEGACY_STORAGE_KEY,
  STORAGE_KEY,
  migrateLegacyState,
} from './initialState';

const DB_NAME = 'cofre_vivo_local_db';
const DB_VERSION = 1;
const STORE_NAME = 'family_state';
const RECORD_KEY = 'primary_profile';

function openLocalDatabase(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function readFromIndexedDB(): Promise<AppState | null> {
  const db = await openLocalDatabase();
  if (!db) return null;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(RECORD_KEY);
      req.onsuccess = () => {
        if (!req.result) {
          resolve(null);
        } else {
          resolve(migrateLegacyState(req.result));
        }
      };
      req.onerror = () => resolve(null);
      tx.oncomplete = () => db.close();
    } catch {
      db.close();
      resolve(null);
    }
  });
}

export async function writeToIndexedDB(state: AppState): Promise<boolean> {
  const db = await openLocalDatabase();
  if (!db) return false;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(state, RECORD_KEY);
      req.onsuccess = () => resolve(true);
      req.onerror = () => resolve(false);
      tx.oncomplete = () => db.close();
    } catch {
      db.close();
      resolve(false);
    }
  });
}

export async function hydrateLocalDatabase(): Promise<AppState> {
  const fromIdb = await readFromIndexedDB();
  if (fromIdb) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(fromIdb));
    } catch {
      // ignore
    }
    return fromIdb;
  }

  try {
    const rawV2 = localStorage.getItem(STORAGE_KEY);
    const rawV1 = localStorage.getItem(LEGACY_STORAGE_KEY);
    const raw = rawV2 || rawV1;
    if (raw) {
      const migrated = migrateLegacyState(JSON.parse(raw));
      await writeToIndexedDB(migrated);
      return migrated;
    }
  } catch {
    // fallback to initial state
  }

  await writeToIndexedDB(INITIAL_APP_STATE);
  return INITIAL_APP_STATE;
}

export function exportLocalBackupJSON(state: AppState): string {
  return JSON.stringify(
    {
      app: 'Cofre Vivo',
      exportedAt: new Date().toISOString(),
      version: 2,
      data: state,
    },
    null,
    2
  );
}

export function parseLocalBackupJSON(
  rawText: string
): { ok: true; state: AppState } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(rawText) as { data?: unknown } | unknown;
    const payload =
      parsed && typeof parsed === 'object' && 'data' in parsed
        ? (parsed as { data: unknown }).data
        : parsed;

    if (
      !payload ||
      typeof payload !== 'object' ||
      !('balances' in payload) ||
      !('settings' in payload) ||
      !('security' in payload)
    ) {
      return {
        ok: false,
        error: 'Arquivo inválido. Selecione um backup exportado pelo Cofre Vivo.',
      };
    }

    const migrated = migrateLegacyState(payload);
    return { ok: true, state: migrated };
  } catch {
    return {
      ok: false,
      error: 'Não foi possível ler o arquivo selecionado. Verifique se é um JSON válido.',
    };
  }
}
