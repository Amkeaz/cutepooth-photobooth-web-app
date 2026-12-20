import {
  ArrowLeft,
  Download,
  Heart,
  Link2,
  Maximize2,
  Printer,
  RotateCcw,
  Send,
  Upload,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  BG_COLOR_SWATCHES,
  BG_PATTERN_OPTIONS,
  FILTER_PRESETS,
} from '../config/customization';
import { FRAME_PRESETS } from '../config/frames';
import type {
  CustomizeState,
  FramePatternType,
  FramePreset,
  LayoutConfig,
} from '../types/booth';
import { renderPhotoboothCanvas } from '../utils/renderCanvas';
import { FrameCardPreview } from './HomePage';

export type CustomizeActionMode =
  | 'solo'
  | 'creator-invite'
  | 'partner-result'
  | 'couple-result-view';

interface CustomizePageProps {
  layout: LayoutConfig;
  customize: CustomizeState;
  customFrames?: FramePreset[];
  onCustomizeChange: (next: CustomizeState) => void;
  onOpenImportFrame?: () => void;
  creatorPhotos: (string | null)[];
  partnerPhotos?: (string | null)[];
  actionMode: CustomizeActionMode;
  onBackToCapture?: () => void;
  onOpenShareModal?: () => void;
  onStartNew: () => void;
}

export function CustomizePage({
  layout,
  customize,
  customFrames = [],
  onCustomizeChange,
  onOpenImportFrame,
  creatorPhotos,
  partnerPhotos = [],
  actionMode,
  onBackToCapture,
  onOpenShareModal,
  onStartNew,
}: CustomizePageProps) {
  const [renderedUrl, setRenderedUrl] = useState<string | null>(null);
  const [isRendering, setIsRendering] = useState(true);
  const [renderError, setRenderError] = useState<string | null>(null);
  const [zoomOpen, setZoomOpen] = useState(false);
  const allFrames = [...customFrames, ...FRAME_PRESETS];

  useEffect(() => {
    let cancelled = false;
    setIsRendering(true);
    setRenderError(null);

    renderPhotoboothCanvas({
      layoutId: layout.id,
      frameId: customize.frameId,
      customFrames,
      creatorPhotos,
      partnerPhotos,
      bgColorOverride: customize.bgColorOverride,
      patternOverride: customize.patternOverride,
      filterId: customize.filterId,
      bottomText: customize.bottomText,
      showDateStamp: customize.showDateStamp,
    })
      .then((canvas) => {
        if (!cancelled) {
          setRenderedUrl(canvas.toDataURL('image/png'));
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setRenderError(err instanceof Error ? err.message : 'Gagal merender foto.');
        }
      })
      .finally(() => {
        if (!cancelled) setIsRendering(false);
      });

    return () => {
      cancelled = true;
    };
  }, [
    creatorPhotos,
    customFrames,
    customize.bgColorOverride,
    customize.bottomText,
    customize.filterId,
    customize.frameId,
    customize.patternOverride,
    customize.showDateStamp,
    layout.id,
    partnerPhotos,
  ]);

  const handleDownload = () => {
    if (!renderedUrl) return;
    const link = document.createElement('a');
    link.href = renderedUrl;
    link.download = `cutepooth-${customize.frameId}-${Date.now()}.png`;
    link.click();
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
      <div className="no-print mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 pb-4">
        <div>
          <div className="text-[11px] font-bold tracking-[0.14em] text-[#ec1977] uppercase">
            {actionMode === 'couple-result-view'
              ? 'HASIL COUPLE PHOTOBOOTH'
              : 'LANGKAH 3 · EDIT DAN UNDUH STRIP FOTOMU'}
          </div>
          {actionMode === 'couple-result-view' && (
            <div className="mt-1 inline-flex items-center gap-1.5 text-sm font-bold text-neutral-800">
              <Heart className="h-4 w-4 fill-current text-[#ec1977]" />
              Foto couple kalian sudah menyatu!
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          {onBackToCapture && (
            <button
              type="button"
              onClick={onBackToCapture}
              className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-4 py-1.5 text-xs font-semibold text-neutral-700 hover:border-neutral-300"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Ambil ulang foto
            </button>
          )}
          <button
            type="button"
            onClick={onStartNew}
            className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-4 py-1.5 text-xs font-semibold text-neutral-700 hover:border-pink-300 hover:text-[#ec1977]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Mulai lagi
          </button>
        </div>
      </div>

      {actionMode === 'creator-invite' && (
        <div className="no-print mb-5 rounded-xl border border-pink-200 bg-[#fdf2f7] px-4 py-2.5 text-xs text-neutral-700">
          Sisi kanan sengaja menunggu pasanganmu — klik <strong>Buat Link Undangan Couple</strong> di sebelah kanan untuk mengirim ke pasanganmu.
        </div>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[0.95fr_1.15fr]">
        {/* Left Column: Sticky Preview */}
        <div className="lg:sticky lg:top-22">
          <div className="flex flex-col items-center justify-center rounded-2xl border border-neutral-200 bg-neutral-50/90 p-6">
            {renderError && (
              <div className="rounded-xl bg-rose-50 p-4 text-xs font-semibold text-rose-700">
                {renderError}
              </div>
            )}

            <div className="print-only-area flex w-full items-center justify-center">
              {renderedUrl ? (
                <img
                  src={renderedUrl}
                  alt="Pratinjau Strip cutepooth"
                  className={`max-h-[70vh] w-auto rounded-xl shadow-md transition-opacity ${
                    isRendering ? 'opacity-65' : 'opacity-100'
                  }`}
                />
              ) : (
                <div className="flex h-80 items-center justify-center text-xs font-semibold text-neutral-500">
                  Merender pratinjau HD...
                </div>
              )}
            </div>

            {renderedUrl && (
              <button
                type="button"
                onClick={() => setZoomOpen(true)}
                className="no-print mt-4 inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-4 py-1.5 text-xs font-semibold text-neutral-700 hover:border-pink-300 hover:text-[#ec1977]"
              >
                <Maximize2 className="h-3.5 w-3.5" />
                Perbesar pratinjau
              </button>
            )}
          </div>
        </div>

        {/* Right Column: Clean Studio Controls */}
        <div className="no-print space-y-5 rounded-2xl border border-neutral-200 bg-white p-5 shadow-[0_2px_14px_rgba(0,0,0,0.03)]">
          {/* 1. Real + Classic + Imported Frame Selector */}
          <div>
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold tracking-wider text-neutral-500 uppercase">
                Frame ({allFrames.length})
              </h3>
              {onOpenImportFrame && (
                <button
                  type="button"
                  onClick={onOpenImportFrame}
                  className="inline-flex items-center gap-1 rounded-full border border-neutral-200 bg-white px-3 py-1 text-[11px] font-semibold text-neutral-700 hover:border-pink-300 hover:text-[#ec1977]"
                >
                  <Upload className="h-3 w-3" />
                  Import Frame
                </button>
              )}
            </div>

            <div className="grid max-h-60 grid-cols-3 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-4">
              {allFrames.map((preset) => {
                const active = preset.id === customize.frameId;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() =>
                      onCustomizeChange({
                        ...customize,
                        frameId: preset.id,
                        bgColorOverride: null,
                        patternOverride: null,
                      })
                    }
                    className={`flex flex-col items-center rounded-xl border p-2 text-center transition ${
                      active
                        ? 'border-[#ec1977] bg-pink-50/50 ring-1 ring-[#ec1977]'
                        : 'border-neutral-200 bg-white hover:border-pink-300'
                    }`}
                  >
                    <FrameCardPreview frame={preset} className="mb-1.5 w-14" />
                    <span className="line-clamp-1 text-[11px] font-bold text-neutral-800">
                      {preset.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Warna Latar (Behind Transparent Frame) */}
          <div className="border-t border-neutral-100 pt-4">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-xs font-bold tracking-wider text-neutral-500 uppercase">
                Warna Latar
              </h3>
              {customize.bgColorOverride && (
                <button
                  type="button"
                  onClick={() =>
                    onCustomizeChange({ ...customize, bgColorOverride: null })
                  }
                  className="text-[11px] font-semibold text-[#ec1977] hover:underline"
                >
                  Reset
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {BG_COLOR_SWATCHES.map((swatch) => {
                const active =
                  customize.bgColorOverride?.toLowerCase() === swatch.hex.toLowerCase();
                return (
                  <button
                    key={swatch.hex}
                    type="button"
                    title={swatch.label}
                    onClick={() =>
                      onCustomizeChange({ ...customize, bgColorOverride: swatch.hex })
                    }
                    style={{ backgroundColor: swatch.hex }}
                    className={`h-7 w-7 rounded-full border transition ${
                      active
                        ? 'scale-110 border-[#ec1977] ring-2 ring-pink-200'
                        : 'border-neutral-300 hover:scale-105'
                    }`}
                  />
                );
              })}
            </div>
          </div>

          {/* 3. Pola Latar */}
          <div className="border-t border-neutral-100 pt-4">
            <h3 className="mb-2 text-xs font-bold tracking-wider text-neutral-500 uppercase">
              Pola Latar
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {BG_PATTERN_OPTIONS.map((opt) => {
                const active =
                  opt.id === 'theme'
                    ? customize.patternOverride === null
                    : customize.patternOverride === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      onCustomizeChange({
                        ...customize,
                        patternOverride:
                          opt.id === 'theme' ? null : (opt.id as FramePatternType),
                      })
                    }
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                      active
                        ? 'bg-neutral-900 text-white'
                        : 'border border-neutral-200 bg-white text-neutral-700 hover:border-neutral-300'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4. Filter */}
          <div className="border-t border-neutral-100 pt-4">
            <h3 className="mb-2 text-xs font-bold tracking-wider text-neutral-500 uppercase">
              Filter Foto
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {FILTER_PRESETS.map((filter) => {
                const active = filter.id === customize.filterId;
                return (
                  <button
                    key={filter.id}
                    type="button"
                    onClick={() =>
                      onCustomizeChange({ ...customize, filterId: filter.id })
                    }
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                      active
                        ? 'bg-[#ec1977] text-white'
                        : 'border border-neutral-200 bg-white text-neutral-700 hover:border-pink-300'
                    }`}
                  >
                    {filter.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 5. Label Opsional & Tanggal */}
          <div className="border-t border-neutral-100 pt-4">
            <h3 className="mb-2 text-xs font-bold tracking-wider text-neutral-500 uppercase">
              Teks &amp; Tanggal (Opsional)
            </h3>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <input
                type="text"
                maxLength={32}
                value={customize.bottomText}
                onChange={(e) =>
                  onCustomizeChange({ ...customize, bottomText: e.target.value })
                }
                placeholder="Kosongkan agar frame bersih"
                className="flex-1 rounded-xl border border-neutral-200 px-3 py-2 text-xs font-medium text-neutral-800 focus:border-[#ec1977] focus:outline-none"
              />
              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-neutral-700">
                <input
                  type="checkbox"
                  checked={customize.showDateStamp}
                  onChange={(e) =>
                    onCustomizeChange({
                      ...customize,
                      showDateStamp: e.target.checked,
                    })
                  }
                  className="h-4 w-4 accent-[#ec1977]"
                />
                Tampilkan tanggal
              </label>
            </div>
          </div>

          {/* 6. Export & Share Couple Link (ALWAYS accessible!) */}
          <div className="space-y-2.5 border-t border-neutral-200 pt-4">
            {(actionMode === 'creator-invite' || actionMode === 'solo') &&
              onOpenShareModal && (
                <button
                  type="button"
                  onClick={onOpenShareModal}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#ec1977] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#d6146a]"
                >
                  <Link2 className="h-4 w-4" />
                  {actionMode === 'creator-invite'
                    ? 'Buat Link Undangan Couple'
                    : 'Kirim ke Pasangan (Buat Link Couple)'}
                </button>
              )}

            {actionMode === 'partner-result' && onOpenShareModal && (
              <button
                type="button"
                onClick={onOpenShareModal}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#ec1977] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#d6146a]"
              >
                <Send className="h-4 w-4" />
                Kirim Balik Link Hasil ke Pasangan
              </button>
            )}

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                disabled={!renderedUrl || isRendering}
                onClick={handleDownload}
                className={`inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold transition disabled:opacity-50 ${
                  actionMode === 'couple-result-view'
                    ? 'bg-[#ec1977] text-white hover:bg-[#d6146a]'
                    : 'border border-neutral-200 bg-white text-neutral-800 hover:border-pink-300'
                }`}
              >
                <Download className="h-4 w-4" />
                Unduh Strip Foto
              </button>

              <button
                type="button"
                disabled={!renderedUrl || isRendering}
                onClick={() => window.print()}
                className="inline-flex items-center justify-center gap-2 rounded-full border border-neutral-200 bg-white px-5 py-2.5 text-sm font-semibold text-neutral-800 transition hover:border-neutral-300 disabled:opacity-50"
              >
                <Printer className="h-4 w-4" />
                Cetak Foto
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Zoom Preview Modal */}
      {zoomOpen && renderedUrl && (
        <div
          onClick={() => setZoomOpen(false)}
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[92vh] max-w-2xl overflow-auto rounded-2xl bg-white p-4 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setZoomOpen(false)}
              className="absolute top-3 right-3 rounded-full bg-neutral-100 p-1.5 text-neutral-700 hover:bg-neutral-200"
            >
              <X className="h-4 w-4" />
            </button>
            <img
              src={renderedUrl}
              alt="Pratinjau Diperbesar"
              className="mx-auto max-h-[82vh] w-auto rounded-lg"
            />
          </div>
        </div>
      )}
    </div>
  );
}
