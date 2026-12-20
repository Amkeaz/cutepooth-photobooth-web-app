import type { FilterPreset, FramePatternType } from '../types/booth';

export const BG_COLOR_SWATCHES: { hex: string; label: string; isDark?: boolean }[] = [
  { hex: '#ffffff', label: 'Putih' },
  { hex: '#fbf6ee', label: 'Cream' },
  { hex: '#f5f5f5', label: 'Abu Terang' },
  { hex: '#ffd9e8', label: 'Pink Susu' },
  { hex: '#fce7f3', label: 'Blush' },
  { hex: '#ffe8d6', label: 'Peach' },
  { hex: '#fef3c7', label: 'Butter' },
  { hex: '#d9f7ee', label: 'Mint' },
  { hex: '#dbeafe', label: 'Sky' },
  { hex: '#ebe0ff', label: 'Lavender' },
  { hex: '#5b1936', label: 'Velvet Rose', isDark: true },
  { hex: '#064e3b', label: 'Emerald', isDark: true },
  { hex: '#18161b', label: 'Hitam Studio', isDark: true },
];

export const BG_PATTERN_OPTIONS: { id: FramePatternType | 'theme'; label: string }[] = [
  { id: 'theme', label: 'Bawaan Tema' },
  { id: 'none', label: 'Polos' },
  { id: 'polkadot', label: 'Titik' },
  { id: 'gingham', label: 'Kotak' },
  { id: 'grid', label: 'Kisi' },
  { id: 'stripes', label: 'Garis' },
  { id: 'checker', label: 'Catur' },
];

export const FILTER_PRESETS: FilterPreset[] = [
  { id: 'normal', label: 'Tanpa', canvasFilter: 'none' },
  { id: 'bw', label: 'Hitam Putih', canvasFilter: 'grayscale(100%) contrast(1.08)' },
  { id: 'sepia', label: 'Sepia', canvasFilter: 'sepia(78%) contrast(1.04) brightness(1.02)' },
  { id: 'warm', label: 'Hangat', canvasFilter: 'sepia(24%) saturate(1.18) brightness(1.04)' },
  { id: 'cool', label: 'Dingin', canvasFilter: 'hue-rotate(12deg) saturate(0.95) contrast(1.04) brightness(1.03)' },
  { id: 'fade', label: 'Film Pudar', canvasFilter: 'contrast(0.88) brightness(1.07) saturate(0.86)' },
];

export function getFilterPreset(id: string): FilterPreset {
  return FILTER_PRESETS.find((f) => f.id === id) ?? FILTER_PRESETS[0];
}
