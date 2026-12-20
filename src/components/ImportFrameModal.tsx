import { Upload, X } from 'lucide-react';
import { useRef, useState } from 'react';
import type { FramePreset } from '../types/booth';

interface ImportFrameModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveFrame: (frame: FramePreset) => void;
}

export function ImportFrameModal({ isOpen, onClose, onSaveFrame }: ImportFrameModalProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [name, setName] = useState('');
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const [insetTop, setInsetTop] = useState(8);
  const [insetRight, setInsetRight] = useState(9);
  const [insetBottom, setInsetBottom] = useState(8);
  const [insetLeft, setInsetLeft] = useState(9);
  const [cornerRadius, setCornerRadius] = useState(14);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const resetAndClose = () => {
    setName('');
    setDataUrl(null);
    setInsetTop(8);
    setInsetRight(9);
    setInsetBottom(8);
    setInsetLeft(9);
    setCornerRadius(14);
    setError(null);
    onClose();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Pilih file gambar (PNG transparan disarankan).');
      return;
    }
    if (file.size > 2.5 * 1024 * 1024) {
      setError('Ukuran file maksimal 2,5 MB agar dapat disimpan di browser.');
      return;
    }

    setError(null);
    if (!name.trim()) {
      setName(file.name.replace(/\.[^.]+$/, '').slice(0, 28));
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDataUrl(reader.result);
      }
    };
    reader.onerror = () => setError('Gagal membaca file gambar.');
    reader.readAsDataURL(file);
  };

  const handleSave = () => {
    if (!dataUrl) {
      setError('Unggah gambar frame terlebih dahulu.');
      return;
    }

    const frame: FramePreset = {
      id: `custom-${Date.now()}`,
      name: name.trim() || 'Frame Kustom',
      category: 'classic',
      description: 'Frame hasil impor lokal dari perangkatmu',
      bgColor: '#ffffff',
      overlayImage: dataUrl,
      windowInsets: {
        top: insetTop / 100,
        right: insetRight / 100,
        bottom: insetBottom / 100,
        left: insetLeft / 100,
      },
      cornerRadius,
      decoration: 'none',
      slotBorderColor: '#e5e5e5',
      accentColor: '#ec1977',
      textColor: '#171717',
      isCustom: true,
    };

    try {
      onSaveFrame(frame);
      resetAndClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan frame.');
    }
  };

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-3xl rounded-2xl border border-neutral-200 bg-white p-6 shadow-xl">
        <div className="mb-5 flex items-start justify-between gap-3 border-b border-neutral-100 pb-4">
          <div>
            <h3 className="text-lg font-bold text-[#171717]">Import Frame Sendiri</h3>
            <p className="mt-0.5 text-xs text-neutral-500">
              Unggah file PNG transparan, atur area foto, lalu pakai langsung di studio. Tersimpan lokal di browser ini.
            </p>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            className="rounded-full p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/webp,image/svg+xml,image/jpeg"
          className="hidden"
          onChange={handleFileChange}
        />

        <div className="grid gap-6 md:grid-cols-[0.9fr_1.1fr]">
          {/* Preview Pane */}
          <div className="flex flex-col items-center justify-center rounded-2xl border border-neutral-200 bg-neutral-50 p-4">
            {dataUrl ? (
              <div
                className="relative w-52 overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-sm"
                style={{ aspectRatio: '1790 / 2240' }}
              >
                <div
                  className="absolute grid grid-cols-2 gap-1 bg-pink-100/70"
                  style={{
                    top: `${insetTop}%`,
                    right: `${insetRight}%`,
                    bottom: `${insetBottom}%`,
                    left: `${insetLeft}%`,
                    borderRadius: `${Math.round(cornerRadius * 0.4)}px`,
                    overflow: 'hidden',
                  }}
                >
                  <div className="bg-pink-200/80" />
                  <div className="bg-violet-200/80" />
                  <div className="bg-violet-200/80" />
                  <div className="bg-pink-200/80" />
                </div>
                <img
                  src={dataUrl}
                  alt="Preview Frame"
                  className="relative z-10 h-full w-full object-contain"
                />
              </div>
            ) : (
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="flex h-64 w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-neutral-300 bg-white p-6 text-center transition hover:border-[#ec1977]"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-pink-50 text-[#ec1977]">
                  <Upload className="h-5 w-5" />
                </span>
                <span className="text-sm font-bold text-neutral-800">Pilih File Frame</span>
                <span className="text-xs text-neutral-500">PNG transparan (maks. 2,5 MB)</span>
              </button>
            )}

            {dataUrl && (
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="mt-3 rounded-full border border-neutral-200 bg-white px-4 py-1.5 text-xs font-semibold text-neutral-700 hover:border-pink-300"
              >
                Ganti file gambar
              </button>
            )}
          </div>

          {/* Properties Pane */}
          <div className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-bold tracking-wider text-neutral-500 uppercase">
                Nama Frame
              </label>
              <input
                type="text"
                maxLength={28}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Mis. Frame Ulang Tahun"
                className="w-full rounded-xl border border-neutral-200 px-3 py-2 text-sm text-neutral-800 focus:border-[#ec1977] focus:outline-none"
              />
            </div>

            <div className="space-y-2.5 rounded-xl border border-neutral-200 bg-neutral-50/70 p-3.5">
              <div className="text-xs font-bold tracking-wider text-neutral-500 uppercase">
                Area Foto (Padding Border)
              </div>

              {(
                [
                  { label: 'Atas', value: insetTop, set: setInsetTop },
                  { label: 'Bawah', value: insetBottom, set: setInsetBottom },
                  { label: 'Kiri', value: insetLeft, set: setInsetLeft },
                  { label: 'Kanan', value: insetRight, set: setInsetRight },
                ] as const
              ).map(({ label, value, set }) => (
                <label key={label} className="flex items-center gap-3 text-xs">
                  <span className="w-12 font-semibold text-neutral-700">{label}</span>
                  <input
                    type="range"
                    min={0}
                    max={25}
                    value={value}
                    onChange={(e) => set(Number(e.target.value))}
                    className="flex-1 accent-[#ec1977]"
                  />
                  <span className="w-9 text-right font-mono-stamp text-neutral-600">
                    {value}%
                  </span>
                </label>
              ))}

              <label className="flex items-center gap-3 pt-1 text-xs">
                <span className="w-12 font-semibold text-neutral-700">Sudut</span>
                <input
                  type="range"
                  min={0}
                  max={48}
                  value={cornerRadius}
                  onChange={(e) => setCornerRadius(Number(e.target.value))}
                  className="flex-1 accent-[#ec1977]"
                />
                <span className="w-9 text-right font-mono-stamp text-neutral-600">
                  {cornerRadius}px
                </span>
              </label>
            </div>

            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                {error}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={resetAndClose}
                className="rounded-full border border-neutral-200 bg-white px-5 py-2.5 text-sm font-semibold text-neutral-700 hover:bg-neutral-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={!dataUrl}
                onClick={handleSave}
                className="rounded-full bg-[#ec1977] px-6 py-2.5 text-sm font-bold text-white transition hover:bg-[#d6146a] disabled:opacity-45"
              >
                Simpan &amp; Pakai Frame
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
