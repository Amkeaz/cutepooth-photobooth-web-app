import {
  ArrowRight,
  Camera,
  CameraOff,
  Check,
  Copy,
  Eye,
  FlipHorizontal,
  ImagePlus,
  Link2,
  LogOut,
  RefreshCw,
  RotateCcw,
  Share2,
  Square,
  Timer,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { useCallback, useRef, useState } from 'react';
import { getFramePreset } from '../config/frames';
import { useCamera } from '../hooks/useCamera';
import { useCountdownCapture } from '../hooks/useCountdownCapture';
import type { CountdownSeconds, FramePreset, LayoutConfig, LocalLinkRecord } from '../types/booth';
import { processUploadedImageFile } from '../utils/image';

interface CoupleSplitStudioProps {
  role: 'creator' | 'partner';
  layout: LayoutConfig;
  selectedTemplateId: string;
  customFrames?: FramePreset[];
  initialTimer: CountdownSeconds;
  creatorPhotos: (string | null)[];
  partnerPhotos?: (string | null)[];
  inviteRecord?: LocalLinkRecord | null;
  isCreatingInvite?: boolean;
  inviteError?: string | null;
  singleUse?: boolean;
  onSingleUseChange?: (value: boolean) => void;
  onCreateInviteLink?: () => Promise<void>;
  onDeleteInviteRecord?: (record: LocalLinkRecord) => Promise<void>;
  onTimerChange: (sec: CountdownSeconds) => void;
  onPhotosChange: (photos: (string | null)[]) => void;
  onExit: () => void;
  onProceed: () => void;
}

export function CoupleSplitStudio({
  role,
  layout,
  selectedTemplateId,
  customFrames = [],
  initialTimer,
  creatorPhotos,
  partnerPhotos = [],
  inviteRecord = null,
  isCreatingInvite = false,
  inviteError = null,
  singleUse = true,
  onSingleUseChange,
  onCreateInviteLink,
  onDeleteInviteRecord,
  onTimerChange,
  onPhotosChange,
  onExit,
  onProceed,
}: CoupleSplitStudioProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const uploadTargetSlotRef = useRef<number>(0);

  const [inspectedSlot, setInspectedSlot] = useState<number | null>(null);
  const [showGhostGuide, setShowGhostGuide] = useState(true);
  const [ghostOpacity, setGhostOpacity] = useState(28);
  const [flipGhost, setFlipGhost] = useState(true);
  const [copiedLink, setCopiedLink] = useState(false);

  const camera = useCamera();
  const activeTemplate = getFramePreset(selectedTemplateId, customFrames);

  const activePhotos = role === 'creator' ? creatorPhotos : partnerPhotos;
  const latestPhotosRef = useRef(activePhotos);
  latestPhotosRef.current = activePhotos;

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
    photos: activePhotos,
    initialTimer,
    onTimerChange,
    onCaptureSlot: handleCaptureSlot,
    onBeep: camera.playBeepSound,
  });

  const filledCount = activePhotos.filter(Boolean).length;
  const emptyCount = layout.slotsPerPerson - filledCount;
  const allFilled = emptyCount === 0;
  const firstEmptySlot = activePhotos.findIndex((p) => !p);
  const nextSlotNumber = (firstEmptySlot >= 0 ? firstEmptySlot : countdown.activeSlot) + 1;
  const inspectedPhoto = inspectedSlot !== null ? activePhotos[inspectedSlot] : null;
  const referenceCreatorPhoto =
    creatorPhotos[inspectedSlot ?? countdown.activeSlot] ?? creatorPhotos[0] ?? null;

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

  const handleCopyInvite = async () => {
    if (!inviteRecord) return;
    try {
      await navigator.clipboard.writeText(inviteRecord.shareUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleShareInvite = async () => {
    if (!inviteRecord || !navigator.share) return;
    try {
      await navigator.share({
        title: 'Ayo foto couple di cutepooth!',
        text: 'Aku udah foto bagianku nih, buka link ini buat samain pose & gabungin foto kita!',
        url: inviteRecord.shareUrl,
      });
    } catch {
      // Cancelled
    }
  };

  const renderLiveCameraPane = (label: string, ghostSrc: string | null) => (
    <div className="relative h-full w-full overflow-hidden bg-[#111114]">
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
        <img
          src={inspectedPhoto}
          alt={`Slot ${inspectedSlot + 1}`}
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : (
        <>
          {ghostSrc && showGhostGuide && (
            <img
              src={ghostSrc}
              alt=""
              aria-hidden="true"
              style={{ opacity: ghostOpacity / 100 }}
              className={`pointer-events-none absolute inset-0 h-full w-full object-cover mix-blend-screen ${
                flipGhost ? '-scale-x-100' : ''
              }`}
            />
          )}

          {camera.isLoading && (
            <div className="absolute inset-0 flex items-center justify-center bg-[#111114]/90 p-3 text-center text-xs font-semibold text-neutral-300">
              Menyalakan kamera...
            </div>
          )}

          {camera.error && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#111114]/95 p-4 text-center text-white">
              <CameraOff className="h-6 w-6 text-neutral-400" />
              <p className="text-[11px] leading-relaxed text-neutral-300">{camera.error}</p>
              <div className="flex flex-wrap justify-center gap-1.5">
                <button
                  type="button"
                  onClick={camera.retryCamera}
                  className="rounded-full border border-white/25 px-3 py-1 text-[11px] font-semibold text-white hover:bg-white/10"
                >
                  Coba Lagi
                </button>
                <button
                  type="button"
                  onClick={() => triggerUploadForSlot(firstEmptySlot >= 0 ? firstEmptySlot : 0)}
                  className="inline-flex items-center gap-1 rounded-full bg-[#ec1977] px-3 py-1 text-[11px] font-bold text-white"
                >
                  <ImagePlus className="h-3.5 w-3.5" />
                  Unggah Foto
                </button>
              </div>
            </div>
          )}

          {countdown.countdownValue !== null && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/25">
              <span className="text-6xl font-extrabold text-white drop-shadow-md">
                {countdown.countdownValue}
              </span>
            </div>
          )}

          {camera.flashActive && (
            <div className="animate-flash pointer-events-none absolute inset-0 bg-white" />
          )}
        </>
      )}

      <span className="absolute bottom-2.5 left-2.5 rounded-full bg-black/75 px-2.5 py-0.5 text-[11px] font-semibold text-white">
        {label}
      </span>
    </div>
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileChange}
      />

      <div className="grid items-start gap-6 lg:grid-cols-[1.5fr_1fr]">
        {/* Left Column: Split Frame Stage */}
        <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-[0_2px_14px_rgba(0,0,0,0.03)]">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-1">
            <span className="text-sm font-bold text-[#ec1977]">
              Photobooth bareng, dari mana saja
            </span>
            <span className="text-xs font-medium text-neutral-500">
              {layout.name} · Frame:{' '}
              <strong className="text-neutral-800">{activeTemplate.name}</strong>
            </span>
          </div>

          <div
            className="grid grid-cols-2 overflow-hidden rounded-xl bg-[#111114]"
            style={{ aspectRatio: String(layout.slotAspectRatio * 2) }}
          >
            {role === 'creator' ? (
              <>
                <div className="relative h-full w-full border-r border-white/15">
                  {renderLiveCameraPane('Kamu', null)}
                </div>
                <div className="relative flex h-full w-full items-center justify-center bg-[#26262a] p-4 text-center">
                  <p className="text-xs font-medium text-neutral-300">
                    Menunggu pasangan setelah link dikirim…
                  </p>
                  <span className="absolute bottom-2.5 left-2.5 rounded-full bg-black/75 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                    Pasangan
                  </span>
                </div>
              </>
            ) : (
              <>
                <div className="relative h-full w-full overflow-hidden border-r border-white/15 bg-[#18181b]">
                  {referenceCreatorPhoto && (
                    <img
                      src={referenceCreatorPhoto}
                      alt="Pose pasangan"
                      className="h-full w-full object-cover"
                    />
                  )}
                  <span className="absolute bottom-2.5 left-2.5 rounded-full bg-black/75 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                    Pasangan #{(inspectedSlot ?? countdown.activeSlot) + 1}
                  </span>
                </div>
                {renderLiveCameraPane('Kamu', referenceCreatorPhoto)}
              </>
            )}
          </div>

          {/* Camera controls & Ghost Pose Guide */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-neutral-200 bg-neutral-50/80 px-3 py-2 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => camera.setMirrored(!camera.mirrored)}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold ${
                  camera.mirrored
                    ? 'bg-[#ec1977] text-white'
                    : 'border border-neutral-200 bg-white text-neutral-700'
                }`}
              >
                <FlipHorizontal className="h-3.5 w-3.5" />
                Mirror
              </button>
              <button
                type="button"
                onClick={() => camera.setSoundEnabled(!camera.soundEnabled)}
                className="inline-flex items-center gap-1 rounded-full border border-neutral-200 bg-white px-2.5 py-1 font-semibold text-neutral-700"
              >
                {camera.soundEnabled ? (
                  <Volume2 className="h-3.5 w-3.5 text-[#ec1977]" />
                ) : (
                  <VolumeX className="h-3.5 w-3.5 text-neutral-400" />
                )}
                Suara
              </button>
              {camera.devices.length > 0 && (
                <select
                  value={camera.selectedDeviceId}
                  onChange={(e) => camera.selectDevice(e.target.value)}
                  className="max-w-[180px] rounded-full border border-neutral-200 bg-white px-2.5 py-1 text-[11px] font-medium text-neutral-800 focus:border-[#ec1977] focus:outline-none"
                >
                  {camera.devices.map((d) => (
                    <option key={d.deviceId} value={d.deviceId}>
                      {d.label}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {role === 'partner' && (
              <div className="flex flex-wrap items-center gap-3">
                <label className="flex cursor-pointer items-center gap-1.5 font-semibold text-neutral-800">
                  <input
                    type="checkbox"
                    checked={showGhostGuide}
                    onChange={(e) => setShowGhostGuide(e.target.checked)}
                    className="h-3.5 w-3.5 accent-[#ec1977]"
                  />
                  <Eye className="h-3.5 w-3.5 text-[#ec1977]" />
                  Ghost Guide
                </label>

                {showGhostGuide && (
                  <>
                    <input
                      type="range"
                      min={10}
                      max={60}
                      value={ghostOpacity}
                      onChange={(e) => setGhostOpacity(Number(e.target.value))}
                      className="w-20 accent-[#ec1977]"
                    />
                    <button
                      type="button"
                      onClick={() => setFlipGhost((v) => !v)}
                      className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                        flipGhost
                          ? 'bg-neutral-900 text-white'
                          : 'border border-neutral-200 bg-white text-neutral-700'
                      }`}
                    >
                      Flip Ghost
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Instant Invite Link Box (Creator) + Capture Controls */}
        <div className="space-y-4">
          {role === 'creator' && (
            <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-[0_2px_14px_rgba(0,0,0,0.03)]">
              <h2 className="text-base font-bold text-[#171717]">Undang pasanganmu</h2>
              <p className="mt-1 text-xs text-neutral-500">
                {allFilled
                  ? 'Fotomu siap! Buat link undangan lalu kirim ke pasanganmu.'
                  : `Ambil atau unggah ${emptyCount} foto lagi untuk mengaktifkan link undangan.`}
              </p>

              {inviteRecord ? (
                <div className="mt-3 space-y-2.5">
                  <button
                    type="button"
                    onClick={handleCopyInvite}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#ec1977] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#d6146a]"
                  >
                    {copiedLink ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    {copiedLink ? 'Link Disalin!' : 'Salin link undangan'}
                  </button>

                  {typeof navigator !== 'undefined' &&
                    typeof navigator.share === 'function' && (
                      <button
                        type="button"
                        onClick={handleShareInvite}
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-neutral-200 bg-white px-4 py-2 text-sm font-semibold text-neutral-800 hover:border-pink-300"
                      >
                        <Share2 className="h-4 w-4" />
                        Bagikan
                      </button>
                    )}

                  <div className="font-mono-stamp break-all rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 text-[11px] text-neutral-700">
                    {inviteRecord.shareUrl}
                  </div>

                  {onDeleteInviteRecord && (
                    <button
                      type="button"
                      onClick={() => void onDeleteInviteRecord(inviteRecord)}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 hover:underline"
                    >
                      <Trash2 className="h-3 w-3" />
                      Hapus link ini
                    </button>
                  )}
                </div>
              ) : (
                <div className="mt-3 space-y-2.5">
                  {onSingleUseChange && (
                    <label className="flex cursor-pointer items-center gap-2 text-xs text-neutral-600">
                      <input
                        type="checkbox"
                        checked={singleUse}
                        onChange={(e) => onSingleUseChange(e.target.checked)}
                        className="h-3.5 w-3.5 accent-[#ec1977]"
                      />
                      Hapus otomatis setelah pasangan kirim balik (Single-use)
                    </label>
                  )}
                  {inviteError && (
                    <div className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                      {inviteError}
                    </div>
                  )}
                  <button
                    type="button"
                    disabled={!allFilled || isCreatingInvite}
                    onClick={() => onCreateInviteLink && void onCreateInviteLink()}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#ec1977] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#d6146a] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <Link2 className="h-4 w-4" />
                    {isCreatingInvite ? 'Membuat Link...' : 'Buat Link Undangan Couple'}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Slot & Capture Panel */}
          <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-[0_2px_14px_rgba(0,0,0,0.03)]">
            <div className="mb-2 flex items-center justify-between text-[11px] font-bold tracking-wider text-neutral-500 uppercase">
              <span>
                {role === 'creator' ? 'Foto Kamu' : 'Sesuaikan Pose'} ({filledCount} /{' '}
                {layout.slotsPerPerson})
              </span>
              {filledCount > 0 && (
                <span className="font-medium normal-case text-neutral-400">
                  Ketuk foto untuk ubah
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {activePhotos.map((photo, idx) => {
                const isInspected = inspectedSlot === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={!photo || countdown.isAutoCapturing}
                    onClick={() => {
                      if (photo) {
                        setInspectedSlot(isInspected ? null : idx);
                        countdown.setActiveSlot(idx);
                      }
                    }}
                    className={`relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-xl border text-xs transition ${
                      isInspected
                        ? 'border-[#ec1977] ring-2 ring-pink-200'
                        : photo
                          ? 'border-neutral-200 hover:border-[#ec1977]'
                          : 'cursor-default border-neutral-100 bg-neutral-100 text-neutral-400'
                    }`}
                  >
                    {photo ? (
                      <>
                        <img
                          src={photo}
                          alt={`Pose ${idx + 1}`}
                          className="h-full w-full object-cover"
                        />
                        <span className="absolute top-1.5 left-1.5 rounded bg-black/65 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                          #{idx + 1}
                        </span>
                      </>
                    ) : (
                      <span className="font-medium">Pose #{idx + 1}</span>
                    )}
                  </button>
                );
              })}
            </div>

            <hr className="my-4 border-neutral-200" />

            {inspectedSlot !== null && inspectedPhoto ? (
              <div className="space-y-2.5">
                <div className="text-center text-xs font-semibold text-neutral-700">
                  Edit Pose Slot #{inspectedSlot + 1}
                </div>
                <button
                  type="button"
                  disabled={!camera.isReady || countdown.isAutoCapturing}
                  onClick={() => {
                    const target = inspectedSlot;
                    setInspectedSlot(null);
                    void countdown.startSingleCountdown(target);
                  }}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#ec1977] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#d6146a] disabled:opacity-45"
                >
                  <Camera className="h-4 w-4" />
                  Ambil ulang foto ini
                </button>
                <button
                  type="button"
                  onClick={() => triggerUploadForSlot(inspectedSlot)}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-neutral-200 bg-white px-5 py-2.5 text-sm font-semibold text-neutral-800 hover:border-pink-300"
                >
                  <Upload className="h-4 w-4 text-[#ec1977]" />
                  Ganti dengan unggahan
                </button>
                <button
                  type="button"
                  onClick={() => setInspectedSlot(null)}
                  className="w-full py-1 text-xs font-semibold text-neutral-500 hover:text-neutral-800"
                >
                  Batal
                </button>
              </div>
            ) : allFilled ? (
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={onProceed}
                  className={`inline-flex w-full items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold transition ${
                    role === 'partner'
                      ? 'bg-[#ec1977] text-white hover:bg-[#d6146a]'
                      : 'border border-neutral-200 bg-white text-neutral-800 hover:border-pink-300'
                  }`}
                >
                  {role === 'creator'
                    ? 'Edit Frame & Pratinjau'
                    : 'Lanjut ke Edit & Unduh'}
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleResetAll}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-neutral-200 bg-white px-5 py-2 text-xs font-semibold text-neutral-600 hover:border-neutral-300"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Ulangi semua pose
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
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
                    className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-neutral-900 px-5 py-3 text-sm font-bold text-white"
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
                      className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#ec1977] px-5 py-3 text-sm font-bold text-white hover:bg-[#d6146a] disabled:opacity-45"
                    >
                      <Camera className="h-4 w-4" />
                      Ambil foto {nextSlotNumber} / {layout.slotsPerPerson}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        triggerUploadForSlot(firstEmptySlot >= 0 ? firstEmptySlot : 0)
                      }
                      className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-pink-200 bg-white px-5 py-2.5 text-sm font-semibold text-[#b0155a] hover:bg-pink-50/60"
                    >
                      <ImagePlus className="h-4 w-4" />
                      Unggah foto
                    </button>
                  </>
                )}
              </div>
            )}

            <div className="mt-4 grid grid-cols-2 gap-2 border-t border-neutral-200 pt-4">
              <button
                type="button"
                onClick={camera.switchCamera}
                className="inline-flex items-center justify-center gap-1.5 rounded-full border border-neutral-200 bg-white px-3 py-2 text-xs font-semibold text-neutral-700 hover:border-neutral-300"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Ganti kamera
              </button>
              <button
                type="button"
                onClick={() => {
                  countdown.stopAutoCapture();
                  onExit();
                }}
                className="inline-flex items-center justify-center gap-1.5 rounded-full border border-neutral-200 bg-white px-3 py-2 text-xs font-semibold text-neutral-700 hover:border-rose-300 hover:text-rose-600"
              >
                <LogOut className="h-3.5 w-3.5" />
                Keluar
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
