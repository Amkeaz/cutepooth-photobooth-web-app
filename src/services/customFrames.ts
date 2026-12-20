import type { FramePreset } from '../types/booth';

const CUSTOM_FRAMES_KEY = 'cutepooth_custom_frames_v1';

export function loadCustomFrames(): FramePreset[] {
  try {
    const raw = localStorage.getItem(CUSTOM_FRAMES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as FramePreset[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCustomFrame(frame: FramePreset): FramePreset[] {
  const current = loadCustomFrames().filter((f) => f.id !== frame.id);
  const next = [frame, ...current];
  try {
    localStorage.setItem(CUSTOM_FRAMES_KEY, JSON.stringify(next));
  } catch {
    throw new Error('Penyimpanan lokal browser penuh. Gunakan gambar frame yang lebih kecil.');
  }
  return next;
}

export function deleteCustomFrame(frameId: string): FramePreset[] {
  const next = loadCustomFrames().filter((f) => f.id !== frameId);
  try {
    localStorage.setItem(CUSTOM_FRAMES_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return next;
}
