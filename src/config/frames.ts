import type { FrameCategory, FramePreset } from '../types/booth';

export const FRAME_CATEGORIES: { id: FrameCategory | 'all'; label: string }[] = [
  { id: 'all', label: 'Semua' },
  { id: 'pastel', label: 'Cute Pastel' },
  { id: 'romantic', label: 'Romantic' },
  { id: 'classic', label: 'Classic' },
];

/**
 * Curated frames sourced from D:\Project_Aplikasi\cutepooth\Sources\frame
 * (copied to public/frames/) plus two minimalist classic solid frames.
 */
export const FRAME_PRESETS: FramePreset[] = [
  {
    id: 'sweet-peach',
    name: 'Sweet Peach',
    category: 'pastel',
    description: 'Frame hamster & peach pastel dengan pinggiran scalloped hangat',
    bgColor: '#fff8f2',
    overlayImage: '/frames/frame-1.png',
    windowInsets: { top: 0.088, right: 0.092, bottom: 0.088, left: 0.092 },
    cornerRadius: 20,
    decoration: 'none',
    slotBorderColor: '#f7d5c2',
    accentColor: '#f0936f',
    textColor: '#8f472e',
  },
  {
    id: 'sakura-days',
    name: 'Sakura Days',
    category: 'romantic',
    description: 'Frame bunga sakura, kelinci, dan pita pink lembut',
    bgColor: '#fff5f8',
    overlayImage: '/frames/frame-2.png',
    windowInsets: { top: 0.088, right: 0.088, bottom: 0.088, left: 0.088 },
    cornerRadius: 24,
    decoration: 'none',
    slotBorderColor: '#f7cad8',
    accentColor: '#ec7ca0',
    textColor: '#8c3351',
  },
  {
    id: 'sweet-day',
    name: 'Sweet Day',
    category: 'pastel',
    description: 'Frame gingham pink-biru pastel dengan kelinci, beruang & pita',
    bgColor: '#fff8fb',
    overlayImage: '/frames/frame-3.png',
    windowInsets: { top: 0.115, right: 0.115, bottom: 0.115, left: 0.115 },
    cornerRadius: 26,
    decoration: 'none',
    slotBorderColor: '#f5c7dc',
    accentColor: '#e574a8',
    textColor: '#7a3558',
  },
  {
    id: 'blush-hearts',
    name: 'Blush Hearts',
    category: 'romantic',
    description: 'Putih minimalis dengan garis pink lembut dan aksen hati halus',
    bgColor: '#ffffff',
    overlayImage: '/frames/frame-4.png',
    windowInsets: { top: 0.088, right: 0.108, bottom: 0.088, left: 0.108 },
    cornerRadius: 18,
    decoration: 'none',
    slotBorderColor: '#f7c5d3',
    accentColor: '#ec8aa6',
    textColor: '#8f3a54',
  },
  {
    id: 'sage-scallop',
    name: 'Sage Scallop',
    category: 'classic',
    description: 'Hijau sage pastel tenang dengan pinggiran scalloped cream',
    bgColor: '#f8faf6',
    overlayImage: '/frames/frame-5.png',
    windowInsets: { top: 0.055, right: 0.068, bottom: 0.055, left: 0.068 },
    cornerRadius: 12,
    decoration: 'none',
    slotBorderColor: '#cbd5c0',
    accentColor: '#8fa382',
    textColor: '#3f4f38',
  },
  {
    id: 'ivory-gold',
    name: 'Ivory Gold',
    category: 'classic',
    description: 'Cream elegan berpadu garis ganda emas dan bintang sudut',
    bgColor: '#fbf7f0',
    overlayImage: '/frames/frame-6.png',
    windowInsets: { top: 0.1, right: 0.12, bottom: 0.1, left: 0.12 },
    cornerRadius: 22,
    decoration: 'none',
    slotBorderColor: '#e5d4a6',
    accentColor: '#c9a653',
    textColor: '#5c4b23',
  },
  {
    id: 'classic-white',
    name: 'Putih Klasik',
    category: 'classic',
    description: 'Frame studio putih polos yang bersih & timeless',
    bgColor: '#ffffff',
    windowInsets: { top: 0.05, right: 0.055, bottom: 0.095, left: 0.055 },
    cornerRadius: 10,
    decoration: 'none',
    slotBorderColor: '#ececec',
    accentColor: '#ec1977',
    textColor: '#171717',
  },
  {
    id: 'classic-black',
    name: 'Hitam Studio',
    category: 'classic',
    description: 'Frame matte hitam polos kontras tinggi ala studio modern',
    bgColor: '#18161b',
    windowInsets: { top: 0.05, right: 0.055, bottom: 0.095, left: 0.055 },
    cornerRadius: 10,
    decoration: 'none',
    slotBorderColor: '#2d2933',
    accentColor: '#f472b6',
    textColor: '#f8fafc',
    isDark: true,
  },
];

export function getFramePreset(id: string, extraFrames: FramePreset[] = []): FramePreset {
  return (
    extraFrames.find((f) => f.id === id) ??
    FRAME_PRESETS.find((f) => f.id === id) ??
    FRAME_PRESETS[0]
  );
}
