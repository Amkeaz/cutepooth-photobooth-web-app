import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { SessionKind, StoredCoupleSession } from '../types/booth';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const SUPABASE_KEY =
  (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined) ||
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined);

function hasValidSupabaseEnv(): boolean {
  if (!SUPABASE_URL || !SUPABASE_KEY) return false;
  if (SUPABASE_URL.includes('your-project-ref')) return false;
  if (SUPABASE_KEY.includes('your_key_here')) return false;
  return true;
}

let cachedClient: SupabaseClient | null = null;

function getSupabaseClient(): SupabaseClient | null {
  if (!hasValidSupabaseEnv()) return null;
  if (!cachedClient) {
    cachedClient = createClient(SUPABASE_URL!, SUPABASE_KEY!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return cachedClient;
}

export function isCloudStorageEnabled(): boolean {
  return hasValidSupabaseEnv();
}

// ---------------------------------------------------------------------------
// IndexedDB Local Fallback Adapter (used when .env Supabase is not configured)
// ---------------------------------------------------------------------------

interface LocalSessionRow extends StoredCoupleSession {
  deleteTokenHash: string;
}

const IDB_NAME = 'cutepooth_local_store';
const IDB_STORE = 'couple_sessions';

function openLocalDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE, { keyPath: 'shortCode' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Gagal membuka IndexedDB lokal.'));
  });
}

async function idbCreate(row: LocalSessionRow): Promise<void> {
  const db = await openLocalDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).put(row);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Gagal menyimpan sesi lokal.'));
  });
}

async function idbGet(shortCode: string): Promise<LocalSessionRow | null> {
  const db = await openLocalDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readonly');
    const req = tx.objectStore(IDB_STORE).get(shortCode);
    req.onsuccess = () => resolve((req.result as LocalSessionRow | undefined) ?? null);
    req.onerror = () => reject(req.error ?? new Error('Gagal membaca sesi lokal.'));
  });
}

async function idbDelete(shortCode: string): Promise<void> {
  const db = await openLocalDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).delete(shortCode);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Gagal menghapus sesi lokal.'));
  });
}

// ---------------------------------------------------------------------------
// Public Unified Session Store API
// ---------------------------------------------------------------------------

export interface CreateSessionInput {
  shortCode: string;
  kind: SessionKind;
  encryptedPayload: string;
  deleteTokenHash: string;
  singleUse: boolean;
}

export async function createCoupleSession(
  input: CreateSessionInput
): Promise<{ expiresAt: string }> {
  const client = getSupabaseClient();
  if (client) {
    const { data, error } = await client.rpc('create_couple_session', {
      p_short_code: input.shortCode,
      p_kind: input.kind,
      p_encrypted_payload: input.encryptedPayload,
      p_delete_token_hash: input.deleteTokenHash,
      p_single_use: input.singleUse,
    });
    if (error) {
      throw new Error(`Gagal menyimpan link ke Supabase: ${error.message}`);
    }
    return { expiresAt: String(data) };
  }

  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  await idbCreate({
    shortCode: input.shortCode,
    kind: input.kind,
    encryptedPayload: input.encryptedPayload,
    deleteTokenHash: input.deleteTokenHash,
    singleUse: input.singleUse,
    expiresAt,
  });
  return { expiresAt };
}

export async function getCoupleSession(
  shortCode: string
): Promise<StoredCoupleSession | null> {
  const client = getSupabaseClient();
  if (client) {
    const { data, error } = await client.rpc('get_couple_session', {
      p_short_code: shortCode,
    });
    if (error) {
      throw new Error(`Gagal memuat sesi couple: ${error.message}`);
    }
    const rows = Array.isArray(data) ? data : [];
    const row = rows[0] as
      | {
          short_code: string;
          kind: SessionKind;
          encrypted_payload: string;
          single_use: boolean;
          expires_at: string;
        }
      | undefined;
    if (!row) return null;
    return {
      shortCode: row.short_code,
      kind: row.kind,
      encryptedPayload: row.encrypted_payload,
      singleUse: row.single_use,
      expiresAt: row.expires_at,
    };
  }

  const local = await idbGet(shortCode);
  if (!local) return null;
  if (new Date(local.expiresAt).getTime() <= Date.now()) {
    await idbDelete(shortCode);
    return null;
  }
  return {
    shortCode: local.shortCode,
    kind: local.kind,
    encryptedPayload: local.encryptedPayload,
    singleUse: local.singleUse,
    expiresAt: local.expiresAt,
  };
}

export async function deleteCoupleSession(
  shortCode: string,
  deleteTokenHash: string
): Promise<boolean> {
  const client = getSupabaseClient();
  if (client) {
    const { data, error } = await client.rpc('delete_couple_session', {
      p_short_code: shortCode,
      p_delete_token_hash: deleteTokenHash,
    });
    if (error) {
      throw new Error(`Gagal menghapus sesi: ${error.message}`);
    }
    return Boolean(data);
  }

  const local = await idbGet(shortCode);
  if (!local || local.deleteTokenHash !== deleteTokenHash) {
    return false;
  }
  await idbDelete(shortCode);
  return true;
}

export async function consumeSingleUseSession(shortCode: string): Promise<boolean> {
  const client = getSupabaseClient();
  if (client) {
    const { data, error } = await client.rpc('consume_couple_session', {
      p_short_code: shortCode,
    });
    if (error) return false;
    return Boolean(data);
  }

  const local = await idbGet(shortCode);
  if (!local || !local.singleUse) return false;
  await idbDelete(shortCode);
  return true;
}
