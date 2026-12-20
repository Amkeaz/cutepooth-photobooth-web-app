import {
  ArrowRight,
  Camera,
  CameraOff,
  ChevronRight,
  FlipHorizontal,
  ImagePlus,
  RefreshCw,
  RotateCcw,
  Square,
  Timer,
  Upload,
  Users,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { useCallback, useRef, useState } from 'react';
import { getFramePreset } from '../config/frames';
import { SOLO_LAYOUTS } from '../config/layouts';
import { useCamera } from '../hooks/useCamera';
import { useCountdownCapture } from '../hooks/useCountdownCapture';
import type { CountdownSeconds, FramePreset, LayoutConfig, LayoutId } from '../types/booth';
import { processUploadedImageFile } from '../utils/image';

interface CameraBoothProps {
  layout: LayoutConfig;
  selectedTemplateId: string;
  customFrames?: FramePreset[];
  initialTimer: CountdownSeconds;
  photos: (string | null)[];
  onSelectLayout: (layoutId: LayoutId) => void;
  onTimerChange: (sec: CountdownSeconds) => void;
  onPhotosChange: (photos: (string | null)[]) => void;
  onOpenTemplates: () => void;
  onOpenCouple: () => void;
  onProceed: () => void;
}

function LayoutIconMini({ rows, cols, active }: { rows: number; cols: number; active: boolean }) {
  const count = rows * cols;
  return (
    <div
      className="grid gap-[2px]"
      style={{
        gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
        width: cols === 1 ? '12px' : '18px',
        height: '18px',
      }}
    >
      {Array.from({ length: count }).map((_, i) => (
        <span
          key={i}
          className={`rounded-[1px] ${active ? 'bg-[#ec1977]' : 'bg-neutral-400'}`}
        />
      ))}
    </div>
  );
}

export function CameraBooth({
  layout,
  selectedTemplateId,
  customFrames = [],
  initialTimer,
  photos,
  onSelectLayout,
  onTimerChange,
  onPhotosChange,
  onOpenTemplates,
  onOpenCouple,
  onProceed,
}: CameraBoothProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const uploadTargetSlotRef = useRef<number>(0);
  const [inspectedSlot, setInspectedSlot] = useState<number | null>(null);

  const camera = useCamera();
  const activeTemplate = getFramePreset(selectedTemplateId, customFrames);

  const latestPhotosRef = useRef(photos);
  latestPhotosRef.current = photos;

  const handleCaptureSlot = useCallback(
    (slotIdx: number) => {
      const dataUrl = camera.capturePhoto(layout.slotAspectRatio);
      if (!dataUrl) return;
      const next = [...latestPhotosRef.current];
      next[slotIdx] = dataUrl;
      latestPhotosRef.current = next;
      onPhotosChange(next);
    },
    [camera, layout.slotAspectRatio, onPhotosChange]
  );

  const countdown = useCountdownCapture({
    totalSlots: layout.slotsPerPerson,
    photos,
    initialTimer,
    onTimerChange,
    onCaptureSlot: handleCaptureSlot,
    onBeep: camera.playBeepSound,
  });

  const filledCount = photos.filter(Boolean).length;
  const emptyCount = layout.slotsPerPerson - filledCount;
  const allFilled = emptyCount === 0;
  const firstEmptySlot = photos.findIndex((p) => !p);
  const nextSlotNumber = (firstEmptySlot >= 0 ? firstEmptySlot : countdown.activeSlot) + 1;

  const triggerUploadForSlot = (slotIdx: number) => {
    uploadTargetSlotRef.current = slotIdx;
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const processed = await processUploadedImageFile(file, layout.slotAspectRatio);
      const target = uploadTargetSlotRef.current;
      const next = [...latestPhotosRef.current];
      next[target] = processed;
      latestPhotosRef.current = next;
      onPhotosChange(next);
      setInspectedSlot(null);
    } catch {
      // Ignore invalid image silently
    }
  };

  const handleResetAll = () => {
    countdown.stopAutoCapture();
    setInspectedSlot(null);
    onPhotosChange(Array.from({ length: layout.slotsPerPerson }, () => null));
  };

  const inspectedPhoto = inspectedSlot !== null ? photos[inspectedSlot] : null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileChange}
      />

      <div className="grid items-start gap-6 lg:grid-cols-[1.55fr_0.95fr]">
        {/* Left Column: Stage Kamera (modeled on Foto kamu 1.png) */}
        <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-[0_2px_14px_rgba(0,0,0,0.03)]">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-1">
            <span className="text-sm font-bold text-[#ec1977]">Ambil Foto</span>
            <button
              type="button"
              onClick={onOpenTemplates}
              className="text-xs font-medium text-neutral-500 hover:text-[#ec1977]"
            >
              Template:{' '}
              <span className="font-semibold text-neutral-800 underline decoration-neutral-300 underline-offset-2">
                {activeTemplate.name}
              </span>
            </button>
          </div>

          <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-[#111114]">
            {/* Always keep <video> mounted so exiting Slot Inspection never loses srcObject */}
            <video
              ref={camera.videoRef}
              autoPlay
              playsInline
              muted
              className={`h-full w-full object-cover ${camera.mirrored ? '-scale-x-100' : ''} ${
                inspectedPhoto !== null ? 'invisible' : 'visible'
              }`}
            />

            {inspectedPhoto !== null && inspectedSlot !== null ? (
              <>
                <img
                  src={inspectedPhoto}
                  alt={`Slot ${inspectedSlot + 1}`}
                  className="absolute inset-0 h-full w-full bg-[#111114] object-contain"
                />
                <div className="absolute top-3 left-3 rounded-full bg-black/70 px-3 py-1 text-xs font-semibold text-white">
                  Inspeksi Slot {inspectedSlot + 1} / {layout.slotsPerPerson}
                </div>
              </>
            ) : (
              <>
                {/* Top-right compact camera controls overlay */}
                <div className="absolute top-3 right-3 flex items-center gap-1 rounded-full bg-white/95 p-1 shadow-sm">
                  <button
                    type="button"
                    onClick={() => camera.setMirrored(!camera.mirrored)}
                    title="Mirror Kamera"
                    className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                      camera.mirrored
                        ? 'bg-[#ec1977] text-white'
                        : 'text-neutral-700 hover:bg-neutral-100'
                    }`}
                  >
                    <FlipHorizontal className="inline h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={camera.switchCamera}
                    title="Ganti Kamera Depan/Belakang"
                    className="rounded-full px-2.5 py-1 text-[11px] font-semibold text-neutral-700 hover:bg-neutral-100"
                  >
                    <RefreshCw className="inline h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => camera.setSoundEnabled(!camera.soundEnabled)}
                    title={camera.soundEnabled ? 'Matikan Suara' : 'Nyalakan Suara'}
                    className="rounded-full px-2.5 py-1 text-[11px] font-semibold text-neutral-700 hover:bg-neutral-100"
                  >
                    {camera.soundEnabled ? (
                      <Volume2 className="inline h-3.5 w-3.5 text-[#ec1977]" />
                    ) : (
                      <VolumeX className="inline h-3.5 w-3.5 text-neutral-400" />
                    )}
                  </button>
                </div>

                {camera.isLoading && (
                  <div className="absolute inset-0 flex items-center justify-center bg-[#111114]/90 text-sm font-semibold text-neutral-200">
                    Menyalakan kamera...
                  </div>
                )}

                {camera.error && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#111114]/95 p-6 text-center text-white">
                    <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-neutral-300">
                      <CameraOff className="h-6 w-6" />
                    </span>
                    <p className="max-w-sm text-xs leading-relaxed text-neutral-300">
                      {camera.error}
                    </p>
                    <div className="flex flex-wrap justify-center gap-2">
                      <button
                        type="button"
                        onClick={camera.retryCamera}
                        className="rounded-full border border-white/20 px-4 py-1.5 text-xs font-semibold text-white hover:bg-white/10"
                      >
                        Coba Lagi
                      </button>
                      <button
                        type="button"
                        onClick={() => triggerUploadForSlot(firstEmptySlot >= 0 ? firstEmptySlot : 0)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#ec1977] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#d6146a]"
                      >
                        <ImagePlus className="h-3.5 w-3.5" />
                        Unggah Foto
                      </button>
                    </div>
                  </div>
                )}

                {countdown.countdownValue !== null && (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/25">
                    <span className="text-7xl font-extrabold text-white drop-shadow-md">
                      {countdown.countdownValue}
                    </span>
                  </div>
                )}

                {camera.flashActive && (
                  <div className="animate-flash pointer-events-none absolute inset-0 bg-white" />
                )}
              </>
            )}
          </div>

          {camera.devices.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs">
              <label
                htmlFor="solo-camera-select"
                className="font-semibold text-neutral-600"
              >
                Perangkat kamera:
              </label>
              <div className="flex items-center gap-2">
                <select
                  id="solo-camera-select"
                  value={camera.selectedDeviceId}
                  onChange={(e) => camera.selectDevice(e.target.value)}
                  className="max-w-[260px] rounded-lg border border-neutral-200 bg-white px-2.5 py-1 text-xs font-medium text-neutral-800 focus:border-[#ec1977] focus:outline-none"
                >
                  {camera.devices.map((d) => (
                    <option key={d.deviceId} value={d.deviceId}>
                      {d.label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={camera.retryCamera}
                  className="rounded-lg border border-neutral-200 bg-white px-2.5 py-1 text-xs font-semibold text-neutral-700 hover:border-pink-300"
                >
                  Muat ulang
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Panel Kontrol (modeled on Foto kamu 1.png) */}
        <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-[0_2px_14px_rgba(0,0,0,0.03)]">
          {/* Layout Selector Strip */}
          <div>
            <div className="mb-2 text-[11px] font-bold tracking-wider text-neutral-500 uppercase">
              Tata Letak
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {SOLO_LAYOUTS.map((item) => {
                const active = item.id === layout.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={countdown.isAutoCapturing}
                    onClick={() => {
                      setInspectedSlot(null);
                      onSelectLayout(item.id);
                    }}
                    className={`flex flex-col items-center justify-center gap-1.5 rounded-xl border py-2 text-[11px] font-semibold transition ${
                      active
                        ? 'border-[#ec1977] bg-pink-50/70 text-[#ec1977]'
                        : 'border-neutral-200 bg-white text-neutral-600 hover:border-neutral-300'
                    }`}
                  >
                    <LayoutIconMini rows={item.rows} cols={item.cols} active={active} />
                    <span>{item.shortLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Slot Progress Grid */}
          <div className="mt-4">
            <div className="mb-2 flex items-center justify-between text-[11px] font-bold tracking-wider text-neutral-500 uppercase">
              <span>
                Foto {Math.min(filledCount + (allFilled ? 0 : 1), layout.slotsPerPerson)} /{' '}
                {layout.slotsPerPerson}
              </span>
              {filledCount > 0 && (
                <span className="font-medium normal-case text-neutral-400">
                  Ketuk foto untuk ubah
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {photos.map((photo, idx) => {
                const isInspected = inspectedSlot === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={!photo || countdown.isAutoCapturing}
                    onClick={() => photo && setInspectedSlot(isInspected ? null : idx)}
                    className={`relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-xl border text-xs transition ${
                      isInspected
                        ? 'border-[#ec1977] ring-2 ring-pink-200'
                        : photo
                          ? 'border-neutral-200 hover:border-[#ec1977]'
                          : 'cursor-default border-neutral-100 bg-neutral-100/90 text-neutral-400'
                    }`}
                  >
                    {photo ? (
                      <>
                        <img
                          src={photo}
                          alt={`Foto ${idx + 1}`}
                          className="h-full w-full object-cover"
                        />
                        <span className="absolute top-1.5 left-1.5 rounded bg-black/60 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                          #{idx + 1}
                        </span>
                      </>
                    ) : (
                      <span className="font-medium">Kosong</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <hr className="my-4 border-neutral-200" />

          {/* Action Area: Inspection State vs Done State vs Capture State */}
          {inspectedSlot !== null && inspectedPhoto ? (
            <div className="space-y-2.5">
              <div className="text-center text-xs font-semibold text-neutral-700">
                Edit Foto Slot #{inspectedSlot + 1}
              </div>
              <button
                type="button"
                disabled={!camera.isReady || countdown.isAutoCapturing}
                onClick={() => {
                  const target = inspectedSlot;
                  setInspectedSlot(null);
                  void countdown.startSingleCountdown(target);
                }}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#ec1977] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#d6146a] disabled:opacity-45"
              >
                <Camera className="h-4 w-4" />
                Ambil ulang foto ini
              </button>
              <button
                type="button"
                onClick={() => triggerUploadForSlot(inspectedSlot)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-neutral-200 bg-white px-5 py-2.5 text-sm font-semibold text-neutral-800 transition hover:border-pink-300"
              >
                <Upload className="h-4 w-4 text-[#ec1977]" />
                Ganti dengan unggahan
              </button>
              <button
                type="button"
                onClick={() => setInspectedSlot(null)}
                className="w-full rounded-full py-1.5 text-xs font-semibold text-neutral-500 hover:text-neutral-800"
              >
                Batal
              </button>
            </div>
          ) : allFilled ? (
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={onProceed}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#ec1977] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#d6146a]"
              >
                Lanjut
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleResetAll}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-neutral-200 bg-white px-5 py-2.5 text-sm font-semibold text-neutral-700 transition hover:border-neutral-300"
              >
                <RotateCcw className="h-4 w-4" />
                Ulangi
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {/* Segmented Timer Toggle: Langsung | 3 detik | 5 detik */}
              <div className="grid grid-cols-3 rounded-full border border-neutral-200 bg-neutral-50 p-1">
                {(
                  [
                    { sec: 0, label: 'Langsung', Icon: Zap },
                    { sec: 3, label: '3 detik', Icon: Timer },
                    { sec: 5, label: '5 detik', Icon: Timer },
                  ] as const
                ).map(({ sec, label, Icon }) => {
                  const active = countdown.countdownSeconds === sec;
                  return (
                    <button
                      key={sec}
                      type="button"
                      disabled={countdown.isAutoCapturing}
                      onClick={() => countdown.setCountdownSeconds(sec)}
                      className={`inline-flex items-center justify-center gap-1 rounded-full py-1.5 text-xs font-semibold transition ${
                        active
                          ? 'bg-white text-[#ec1977] shadow-xs'
                          : 'text-neutral-500 hover:text-neutral-800'
                      }`}
                    >
                      <Icon className="h-3 w-3" />
                      {label}
                    </button>
                  );
                })}
              </div>

              {countdown.isAutoCapturing ? (
                <button
                  type="button"
                  onClick={countdown.stopAutoCapture}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-neutral-900 px-5 py-3 text-sm font-bold text-white hover:bg-neutral-800"
                >
                  <Square className="h-4 w-4 fill-current" />
                  Hentikan
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={!camera.isReady}
                    onClick={() => void countdown.startNextCapture()}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#ec1977] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#d6146a] disabled:opacity-45"
                  >
                    <Camera className="h-4 w-4" />
                    Ambil foto {nextSlotNumber} / {layout.slotsPerPerson}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      triggerUploadForSlot(firstEmptySlot >= 0 ? firstEmptySlot : 0)
                    }
                    className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-pink-200 bg-white px-5 py-2.5 text-sm font-semibold text-[#b0155a] transition hover:bg-pink-50/60"
                  >
                    <ImagePlus className="h-4 w-4" />
                    Unggah foto
                  </button>

                  {layout.slotsPerPerson > 1 && camera.isReady && (
                    <button
                      type="button"
                      onClick={() => void countdown.startAutoSequence()}
                      className="w-full py-1 text-center text-xs font-semibold text-neutral-500 hover:text-[#ec1977]"
                    >
                      Auto-capture semua slot ({emptyCount} tersisa)
                    </button>
                  )}

                  <p className="text-center text-[11px] text-neutral-400">
                    Sisa {emptyCount} dari {layout.slotsPerPerson} slot kosong
                  </p>
                </>
              )}
            </div>
          )}

          {/* Bottom Collaboration Card (modeled on Foto kamu 1.png) */}
          <button
            type="button"
            onClick={onOpenCouple}
            className="mt-4 flex w-full items-center justify-between gap-3 rounded-xl border border-pink-100 bg-[#fdf2f7] p-3 text-left transition hover:border-pink-300"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-[#ec1977] shadow-2xs">
                <Users className="h-4 w-4" />
              </span>
              <div>
                <div className="text-xs font-bold text-neutral-900">
                  Foto bareng dari mana saja
                </div>
                <div className="text-[11px] text-neutral-600">
                  Kirim link ke pasangan &amp; samakan gaya pose.
                </div>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-neutral-400" />
          </button>
        </div>
      </div>
    </div>
  );
}
