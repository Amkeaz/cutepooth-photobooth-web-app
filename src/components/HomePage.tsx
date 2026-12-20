import { ArrowRight, Heart, Users } from 'lucide-react';
import { FRAME_PRESETS } from '../config/frames';
import type { FramePreset } from '../types/booth';
import type { NavRoute } from './Navbar';

interface HomePageProps {
  customFrames?: FramePreset[];
  onStartCapture: (templateId?: string) => void;
  onNavigate: (route: NavRoute) => void;
}

export function getFrameVisualStyle(frame: FramePreset): React.CSSProperties {
  return {
    backgroundColor: frame.bgColor,
  };
}

export function FrameCardPreview({
  frame,
  className = '',
}: {
  frame: FramePreset;
  className?: string;
}) {
  return (
    <div
      className={`relative overflow-hidden rounded-xl border border-neutral-200 shadow-sm ${className}`}
      style={{ aspectRatio: '1790 / 2240', backgroundColor: frame.bgColor }}
    >
      <div
        className="absolute grid grid-cols-1 gap-1"
        style={{
          top: `${frame.windowInsets.top * 100}%`,
          right: `${frame.windowInsets.right * 100}%`,
          bottom: `${frame.windowInsets.bottom * 100}%`,
          left: `${frame.windowInsets.left * 100}%`,
          borderRadius: `${Math.round((frame.cornerRadius ?? 0) * 0.35)}px`,
          overflow: 'hidden',
        }}
      >
        <div className={frame.isDark ? 'bg-zinc-700/80' : 'bg-neutral-200/80'} />
        <div className={frame.isDark ? 'bg-zinc-800/80' : 'bg-neutral-100'} />
      </div>
      {frame.overlayImage && (
        <img
          src={frame.overlayImage}
          alt={frame.name}
          className="relative z-10 h-full w-full object-contain"
        />
      )}
    </div>
  );
}

export function HomePage({
  customFrames = [],
  onStartCapture,
  onNavigate,
}: HomePageProps) {
  const allFrames = [...customFrames, ...FRAME_PRESETS];

  return (
    <div>
      {/* Hero Section */}
      <section className="border-b border-pink-100 bg-[#fdf2f7]">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1.15fr_0.85fr] lg:py-16">
          <div>
            <span className="inline-block rounded-full bg-pink-100 px-3 py-1 text-[11px] font-bold tracking-wide text-[#b0155a] uppercase">
              Photo Booth Online 100% Privat
            </span>

            <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-[#171717] sm:text-5xl">
              Photobooth Online &amp; Couple Link
            </h1>

            <p className="mt-4 max-w-xl text-base leading-relaxed text-neutral-600">
              Ambil foto dengan webcam laptop atau kamera HP dalam berbagai ukuran (`1×2` sampai `4×2`), pakai frame pilihan atau impor frame sendiri, lalu unduh atau kirim link couple ke pasanganmu.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onStartCapture()}
                className="inline-flex items-center gap-2 rounded-full bg-[#ec1977] px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#d6146a]"
              >
                Mulai Photo Booth
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('couple')}
                className="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white px-5 py-3 text-sm font-semibold text-neutral-800 transition hover:border-pink-300 hover:text-[#ec1977]"
              >
                <Users className="h-4 w-4 text-[#ec1977]" />
                Foto Bareng
              </button>
            </div>

            <p className="mt-4 text-xs text-neutral-500">
              Gratis · Tanpa daftar · Enkripsi E2EE di browser
            </p>
          </div>

          {/* Fanned Real Frame Showcase */}
          <div className="flex items-center justify-center py-4">
            <div className="relative flex items-center justify-center">
              {FRAME_PRESETS[1] && (
                <div className="w-32 -rotate-6 transform transition hover:z-20 hover:rotate-0 sm:w-36">
                  <FrameCardPreview frame={FRAME_PRESETS[1]} />
                </div>
              )}
              {FRAME_PRESETS[0] && (
                <div className="z-10 -mx-5 w-36 -translate-y-2 shadow-md transition hover:z-20 sm:w-44">
                  <FrameCardPreview frame={FRAME_PRESETS[0]} />
                </div>
              )}
              {FRAME_PRESETS[5] && (
                <div className="w-32 rotate-6 transform transition hover:z-20 hover:rotate-0 sm:w-36">
                  <FrameCardPreview frame={FRAME_PRESETS[5]} />
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Frame Picker Grid */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold text-[#171717]">
              Pilih Frame Photo Booth Kamu
            </h2>
            <p className="mt-1 text-sm text-neutral-500">
              Ketuk frame untuk langsung masuk ke studio, atau impor frame buatanmu sendiri di menu Templat.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('templates')}
            className="inline-flex items-center gap-1 text-sm font-semibold text-[#ec1977] hover:underline"
          >
            Lihat semua &amp; impor frame
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {allFrames.slice(0, 8).map((frame) => (
            <button
              key={frame.id}
              type="button"
              onClick={() => onStartCapture(frame.id)}
              className="group flex flex-col items-center rounded-2xl border border-neutral-200 bg-white p-4 text-center transition hover:border-pink-300 hover:shadow-sm"
            >
              <FrameCardPreview frame={frame} className="mb-3 w-32 sm:w-36" />
              <span className="text-sm font-bold text-neutral-900 group-hover:text-[#ec1977]">
                {frame.name} →
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Couple Async Feature Block */}
      <section className="border-t border-neutral-100 bg-neutral-50/70">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-2">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight text-[#171717]">
              Foto Bareng Pasangan dari Mana Saja
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-neutral-600">
              Ambil foto bagianmu terlebih dahulu, salin link terenkripsi untuk pasanganmu, dan biarkan dia berpose sambil melihat posisimu secara berdampingan dengan panduan Ghost Pose Guide. Hasil akhir otomatis menyatu dalam frame pilihan kalian.
            </p>
            <div className="mt-6">
              <button
                type="button"
                onClick={() => onNavigate('couple')}
                className="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white px-5 py-2.5 text-sm font-semibold text-neutral-800 transition hover:border-pink-300 hover:text-[#ec1977]"
              >
                <Heart className="h-4 w-4 text-[#ec1977]" />
                Buka Studio Foto Bareng
              </button>
            </div>
          </div>

          <div className="flex justify-center">
            <div className="w-full max-w-sm rounded-2xl border border-neutral-200 bg-white p-4 shadow-xs">
              <div className="grid grid-cols-2 overflow-hidden rounded-xl border border-neutral-200">
                <div className="flex aspect-[3/4] flex-col items-center justify-center border-r border-white bg-pink-50 p-3 text-center">
                  <span className="rounded-full bg-[#ec1977] px-2.5 py-0.5 text-[10px] font-bold text-white">
                    Sisi Kamu
                  </span>
                  <span className="mt-2 text-xs font-medium text-neutral-600">
                    Foto 1 tersimpan
                  </span>
                </div>
                <div className="flex aspect-[3/4] flex-col items-center justify-center bg-neutral-900 p-3 text-center text-white">
                  <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold">
                    Pasangan
                  </span>
                  <span className="mt-2 text-xs text-neutral-300">
                    Menyesuaikan pose via link
                  </span>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between text-xs text-neutral-500">
                <span className="font-semibold text-neutral-700">Enkripsi AES-GCM</span>
                <span>Otomatis terhapus 24 jam</span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
