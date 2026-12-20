export type BoothMode = 'solo' | 'couple';

export type SoloLayoutId =
  | 'solo-single'
  | 'solo-2'
  | 'solo-3'
  | 'solo-strip'
  | 'solo-grid'
  | 'solo-3x2'
  | 'solo-4x2';
export type CoupleLayoutId = 'couple-duo' | 'couple-grid' | 'couple-3x2' | 'couple-strip';
export type LayoutId = SoloLayoutId | CoupleLayoutId;

export interface LayoutConfig {
  id: LayoutId;
  shortLabel: string;
  mode: BoothMode;
  name: string;
  subtitle: string;
  slotsPerPerson: number;
  rows: number;
  cols: number;
  /** Width / Height ratio of a single person's slot */
  slotAspectRatio: number;
  pairedSideBySide: boolean;
}

export type FrameCategory = 'classic' | 'pastel' | 'romantic' | 'cool' | 'pattern';

export type FramePatternType =
  | 'none'
  | 'gingham'
  | 'polkadot'
  | 'stripes'
  | 'checker'
  | 'grid';

export type FrameDecorationType =
  | 'none'
  | 'hearts'
  | 'stars'
  | 'film-sprockets'
  | 'pinstripe'
  | 'double-border';

export interface FrameWindowInsets {
  /** Fraction of canvas width/height reserved for the frame border artwork */
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface FramePreset {
  id: string;
  name: string;
  category: FrameCategory;
  description: string;
  bgColor: string;
  overlayImage?: string;
  windowInsets: FrameWindowInsets;
  cornerRadius?: number;
  isCustom?: boolean;
  gradient?: {
    from: string;
    via?: string;
    to: string;
    angleDeg?: number;
  };
  pattern?: {
    type: FramePatternType;
    color: string;
    size?: number;
    opacity?: number;
  };
  decoration: FrameDecorationType;
  slotBorderColor: string;
  accentColor: string;
  textColor: string;
  isDark?: boolean;
}

export type FilterId = 'normal' | 'bw' | 'sepia' | 'warm' | 'cool' | 'fade';

export interface FilterPreset {
  id: FilterId;
  label: string;
  canvasFilter: string;
}

export interface CustomizeState {
  frameId: string;
  bgColorOverride: string | null;
  patternOverride: FramePatternType | null;
  filterId: FilterId;
  bottomText: string;
  showDateStamp: boolean;
}

export type CountdownSeconds = 0 | 3 | 5;

export type SessionKind = 'invite' | 'result';

export interface EncryptedCouplePayload {
  version: 1;
  kind: SessionKind;
  layoutId: CoupleLayoutId;
  frameId: string;
  creatorPhotos: string[];
  partnerPhotos?: string[];
  customization?: Partial<CustomizeState>;
  createdAt: number;
}

export interface StoredCoupleSession {
  shortCode: string;
  kind: SessionKind;
  encryptedPayload: string;
  singleUse: boolean;
  expiresAt: string;
}

export interface LocalLinkRecord {
  shortCode: string;
  kind: SessionKind;
  layoutId: CoupleLayoutId;
  deleteToken: string;
  shareUrl: string;
  singleUse: boolean;
  expiresAt: string;
  createdAt: string;
}
