import { describe, expect, it } from 'vitest';
import {
  BG_COLOR_SWATCHES,
  BG_PATTERN_OPTIONS,
  FILTER_PRESETS,
  getFilterPreset,
} from '../config/customization';
import { FRAME_PRESETS, getFramePreset } from '../config/frames';
import { COUPLE_LAYOUTS, SOLO_LAYOUTS, getLayoutConfig } from '../config/layouts';
import type { EncryptedCouplePayload, FramePreset } from '../types/booth';
import {
  decryptPayload,
  encryptPayload,
  generateDeleteToken,
  generateSecretKey,
  generateShortCode,
  sha256Hex,
} from '../utils/crypto';
import { computeCanvasGeometry } from '../utils/renderCanvas';

describe('cutepooth crypto utilities', () => {
  it('encrypts and decrypts a couple payload with customization overrides round-trip', async () => {
    const key = generateSecretKey();
    const payload: EncryptedCouplePayload = {
      version: 1,
      kind: 'invite',
      layoutId: 'couple-3x2',
      frameId: 'sakura-days',
      creatorPhotos: ['data:image/jpeg;base64,ZmFrZQ=='],
      customization: {
        bgColorOverride: '#ffd9e8',
        patternOverride: 'polkadot',
        filterId: 'warm',
        bottomText: 'kita berdua',
        showDateStamp: true,
      },
      createdAt: 1700000000000,
    };

    const encrypted = await encryptPayload(payload, key);
    const decrypted = await decryptPayload(encrypted, key);

    expect(decrypted).toEqual(payload);
  });

  it('rejects decryption with a wrong key', async () => {
    const keyA = generateSecretKey();
    const keyB = generateSecretKey();
    const payload: EncryptedCouplePayload = {
      version: 1,
      kind: 'invite',
      layoutId: 'couple-strip',
      frameId: 'sweet-peach',
      creatorPhotos: ['data:image/jpeg;base64,ZmFrZQ=='],
      createdAt: 1700000000000,
    };

    const encrypted = await encryptPayload(payload, keyA);
    await expect(decryptPayload(encrypted, keyB)).rejects.toThrow();
  });

  it('hashes delete tokens consistently into 64-char SHA-256 hex', async () => {
    const token = generateDeleteToken();
    const h1 = await sha256Hex(token);
    const h2 = await sha256Hex(token);

    expect(h1).toBe(h2);
    expect(h1).toMatch(/^[a-f0-9]{64}$/);
  });

  it('generates URL-safe short codes', () => {
    const code = generateShortCode(10);
    expect(code).toMatch(/^[a-z0-9]{10}$/);
  });
});

describe('layouts, built-in + classic + custom frames, and canvas geometry', () => {
  it('covers all 7 solo layouts (including 3x2 & 4x2) and 4 couple layouts', () => {
    expect(SOLO_LAYOUTS).toHaveLength(7);
    expect(COUPLE_LAYOUTS).toHaveLength(4);
    expect(getLayoutConfig('solo-3x2').slotsPerPerson).toBe(6);
    expect(getLayoutConfig('solo-4x2').slotsPerPerson).toBe(8);
    expect(getLayoutConfig('couple-duo').pairedSideBySide).toBe(true);
    expect(getLayoutConfig('couple-3x2').slotsPerPerson).toBe(3);
    expect(getLayoutConfig('couple-strip').slotsPerPerson).toBe(4);
  });

  it('includes all 6 PNG overlay frames and 2 simple classic frames', () => {
    expect(FRAME_PRESETS).toHaveLength(8);
    const pngFrames = FRAME_PRESETS.filter((f) => Boolean(f.overlayImage));
    const classicSolidFrames = FRAME_PRESETS.filter((f) => !f.overlayImage);

    expect(pngFrames).toHaveLength(6);
    expect(classicSolidFrames.map((f) => f.id)).toEqual(['classic-white', 'classic-black']);
    expect(getFramePreset('unknown-id').id).toBe('sweet-peach');

    expect(BG_COLOR_SWATCHES.length).toBe(13);
    expect(BG_PATTERN_OPTIONS.length).toBe(7);
    expect(FILTER_PRESETS.length).toBe(6);
    expect(getFilterPreset('sepia').canvasFilter).toContain('sepia');
  });

  it('resolves custom imported frames and computes accurate canvas geometry', () => {
    const custom: FramePreset = {
      id: 'custom-123',
      name: 'My Frame',
      category: 'classic',
      description: 'Imported',
      bgColor: '#ffffff',
      overlayImage: 'data:image/png;base64,ZmFrZQ==',
      windowInsets: { top: 0.12, right: 0.12, bottom: 0.12, left: 0.12 },
      cornerRadius: 16,
      decoration: 'none',
      slotBorderColor: '#eee',
      accentColor: '#ec1977',
      textColor: '#171717',
      isCustom: true,
    };

    expect(getFramePreset('custom-123', [custom]).name).toBe('My Frame');

    const geomCustom = computeCanvasGeometry('solo-4x2', 'custom-123', [custom]);
    const geomClassic = computeCanvasGeometry('solo-4x2', 'classic-white');

    expect(geomCustom.width).toBe(1074);
    expect(geomCustom.height).toBe(1344);
    expect(geomCustom.innerWidth).toBeLessThan(geomClassic.innerWidth);
  });
});
