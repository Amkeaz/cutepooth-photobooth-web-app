import type { LocalLinkRecord } from '../types/booth';

const STORAGE_KEY = 'cutepooth_link_history_v1';

export function loadLocalLinkHistory(): LocalLinkRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as LocalLinkRecord[];
    const now = Date.now();
    // Filter out expired records
    const active = parsed.filter((item) => new Date(item.expiresAt).getTime() > now);
    if (active.length !== parsed.length) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(active));
    }
    return active;
  } catch {
    return [];
  }
}

export function saveLocalLinkRecord(record: LocalLinkRecord): LocalLinkRecord[] {
  const current = loadLocalLinkHistory().filter((r) => r.shortCode !== record.shortCode);
  const next = [record, ...current].slice(0, 15);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore quota errors
  }
  return next;
}

export function removeLocalLinkRecord(shortCode: string): LocalLinkRecord[] {
  const next = loadLocalLinkHistory().filter((r) => r.shortCode !== shortCode);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore quota errors
  }
  return next;
}
