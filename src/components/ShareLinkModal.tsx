import { Check, Copy, Lock, Share2, ShieldAlert, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { isCloudStorageEnabled } from '../services/sessionStore';
import type { LocalLinkRecord, SessionKind } from '../types/booth';

interface ShareLinkModalProps {
  isOpen: boolean;
  kind: SessionKind;
  isGenerating: boolean;
  error: string | null;
  record: LocalLinkRecord | null;
  singleUse: boolean;
  onSingleUseChange: (value: boolean) => void;
  onGenerate: () => Promise<void>;
  onDeleteNow: (record: LocalLinkRecord) => Promise<void>;
  onClose: () => void;
}

export function ShareLinkModal({
  isOpen,
  kind,
  isGenerating,
  error,
  record,
  singleUse,
  onSingleUseChange,
  onGenerate,
  onDeleteNow,
  onClose,
}: ShareLinkModalProps) {
  const [copied, setCopied] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (!isOpen) return null;

  const cloudEnabled = isCloudStorageEnabled();

  const handleCopy = async () => {
    if (!record) return;
    try {
      await navigator.clipboard.writeText(record.shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleNativeShare = async () => {
    if (!record || !navigator.share) return;
    try {
      await navigator.share({
        title:
          kind === 'invite'
            ? 'Ayo foto couple di cutepooth!'
            : 'Hasil foto couple kita di cutepooth!',
        text:
          kind === 'invite'
            ? 'Aku udah foto bagianku nih, buka link ini buat samain pose & gabungin foto kita!'
            : 'Ini hasil foto couple kita di cutepooth!',
        url: record.shareUrl,
      });
    } catch {
      // User cancelled native share
    }
  };

  const handleDelete = async () => {
    if (!record) return;
    setDeleting(true);
    try {
      await onDeleteNow(record);
      onClose();
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl border border-neutral-200 bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-pink-50 px-2.5 py-0.5 text-[11px] font-bold text-[#ec1977]">
              <Lock className="h-3 w-3" />
              Enkripsi End-to-End (E2EE)
            </span>
            <h3 className="mt-2 text-lg font-bold text-[#171717]">
              {kind === 'invite'
                ? 'Buat Link Undangan Couple'
                : 'Kirim Balik Link Hasil Couple'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {!cloudEnabled && (
          <div className="mb-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <span>
              <strong>Mode Uji Lokal (IndexedDB):</strong> `.env` Supabase belum diisi. Link ini dapat dibuka langsung di <strong>tab lain pada browser yang sama</strong>. Sambungkan Supabase sesuai `.env.example` untuk berbagi lintas perangkat.
            </span>
          </div>
        )}

        {!record ? (
          <div className="space-y-4">
            <p className="text-sm text-neutral-600">
              {kind === 'invite'
                ? 'Fotomu dienkripsi di browser sebelum disimpan sementara selama 24 jam. Kunci dekripsi hanya berada di URL.'
                : 'Foto couple gabungan kalian akan dienkripsi dan dikemas ke link pendek berdurasi 24 jam.'}
            </p>

            {kind === 'invite' && (
              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-neutral-200 bg-neutral-50 p-3 text-xs text-neutral-700">
                <input
                  type="checkbox"
                  checked={singleUse}
                  onChange={(e) => onSingleUseChange(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#ec1977]"
                />
                <span>
                  <strong>Single-use:</strong> Hapus link undangan otomatis begitu pasangan selesai mengirim balik link hasil.
                </span>
              </label>
            )}

            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700">
                {error}
              </div>
            )}

            <button
              type="button"
              disabled={isGenerating}
              onClick={onGenerate}
              className="w-full rounded-full bg-[#ec1977] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#d6146a] disabled:opacity-60"
            >
              {isGenerating ? 'Mengenkripsi & Membuat Link...' : 'Buat Link Sekarang'}
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-3.5">
              <div className="mb-1.5 text-xs font-bold text-[#ec1977]">
                Link Siap Dikirim (Aktif 24 Jam)
              </div>
              <div className="font-mono-stamp break-all rounded-lg border border-neutral-200 bg-white p-2.5 text-xs text-neutral-800">
                {record.shareUrl}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#ec1977] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#d6146a]"
              >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copied ? 'Link Disalin!' : 'Salin link undangan'}
              </button>

              {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
                <button
                  type="button"
                  onClick={handleNativeShare}
                  className="inline-flex items-center justify-center gap-1.5 rounded-full border border-neutral-200 bg-white px-4 py-2.5 text-sm font-semibold text-neutral-800 hover:border-pink-300"
                >
                  <Share2 className="h-4 w-4" />
                  Bagikan
                </button>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-neutral-200 pt-3">
              <span className="text-xs text-neutral-500">
                {record.singleUse ? 'Mode: Single-use aktif' : 'Berlaku 24 jam'}
              </span>
              <button
                type="button"
                disabled={deleting}
                onClick={handleDelete}
                className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {deleting ? 'Menghapus...' : 'Hapus Link Sekarang'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
