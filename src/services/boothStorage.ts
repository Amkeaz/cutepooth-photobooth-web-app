import { getFramePreset } from '../config/frames';
import type { CountdownSeconds, CustomizeState, LayoutId } from '../types/booth';

const KEYS = {
  layoutId: 'cutepooth_captureLayoutId',
  timerSeconds: 'cutepooth_captureTimerSeconds',
  templateId: 'cutepooth_selectedTemplateId',
  capturedPhotos: 'cutepooth_capturedPhotos',
  customizeState: 'cutepooth_customizeState',
} as const;

export interface PersistedBoothState {
  layoutId: LayoutId;
  timerSeconds: CountdownSeconds;
  templateId: string;
  photos: (string | null)[];
  customize: CustomizeState;
}

const DEFAULT_FRAME_ID = 'sweet-peach';

const DEFAULT_CUSTOMIZE: CustomizeState = {
  frameId: DEFAULT_FRAME_ID,
  bgColorOverride: null,
  patternOverride: null,
  filterId: 'normal',
  bottomText: '',
  showDateStamp: false,
};

export function loadPersistedBoothState(): PersistedBoothState {
  try {
    const layoutId = (localStorage.getItem(KEYS.layoutId) as LayoutId | null) ?? 'solo-strip';
    const rawTimer = Number(localStorage.getItem(KEYS.timerSeconds));
    const timerSeconds: CountdownSeconds =
      rawTimer === 0 || rawTimer === 3 || rawTimer === 5 ? rawTimer : 3;
    const rawTemplateId = localStorage.getItem(KEYS.templateId) ?? DEFAULT_FRAME_ID;
    const templateId = getFramePreset(rawTemplateId).id;

    const rawPhotos = localStorage.getItem(KEYS.capturedPhotos);
    const photos = rawPhotos ? (JSON.parse(rawPhotos) as (string | null)[]) : [];

    const rawCustomize = localStorage.getItem(KEYS.customizeState);
    const parsedCustomize = rawCustomize
      ? (JSON.parse(rawCustomize) as Partial<CustomizeState>)
      : {};

    return {
      layoutId,
      timerSeconds,
      templateId,
      photos,
      customize: { ...DEFAULT_CUSTOMIZE, ...parsedCustomize, frameId: templateId },
    };
  } catch {
    return {
      layoutId: 'solo-strip',
      timerSeconds: 3,
      templateId: DEFAULT_FRAME_ID,
      photos: [],
      customize: DEFAULT_CUSTOMIZE,
    };
  }
}

export function savePersistedLayout(layoutId: LayoutId): void {
  try {
    localStorage.setItem(KEYS.layoutId, layoutId);
  } catch {
    // Ignore storage quota issues
  }
}

export function savePersistedTimer(seconds: CountdownSeconds): void {
  try {
    localStorage.setItem(KEYS.timerSeconds, String(seconds));
  } catch {
    // Ignore
  }
}

export function savePersistedPhotos(photos: (string | null)[]): void {
  try {
    localStorage.setItem(KEYS.capturedPhotos, JSON.stringify(photos));
  } catch {
    // Ignore storage quota issues
  }
}

export function savePersistedCustomize(customize: CustomizeState): void {
  try {
    localStorage.setItem(KEYS.templateId, customize.frameId);
    localStorage.setItem(KEYS.customizeState, JSON.stringify(customize));
  } catch {
    // Ignore
  }
}

export function clearPersistedPhotos(): void {
  try {
    localStorage.removeItem(KEYS.capturedPhotos);
  } catch {
    // Ignore
  }
}
