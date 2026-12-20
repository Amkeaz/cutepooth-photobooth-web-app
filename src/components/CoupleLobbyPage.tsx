import { Check, Copy, Link2, Trash2, Users } from 'lucide-react';
import { useState } from 'react';
import { COUPLE_LAYOUTS } from '../config/layouts';
import type { CoupleLayoutId, LayoutId, LocalLinkRecord } from '../types/booth';

interface CoupleLobbyPageProps {
  selectedLayoutId: CoupleLayoutId;
  onSelectLayout: (layoutId: LayoutId) => void;
  onStartCoupleCreator: () => void;
  onOpenPastedLink: (rawInput: string) => void;
  linkHistory: LocalLinkRecord[];
  onDeleteLinkRecord: (record: LocalLinkRecord) => Promise<void>;
  onOpenLinkRecord: (record: LocalLinkRecord) => void;
}

export function CoupleLobbyPage({
  selectedLayoutId,
  onSelectLayout,
  onStartCoupleCreator,
  onOpenPastedLink,
  linkHistory,
  onDeleteLinkRecord,
  onOpenLinkRecord,
}: CoupleLobbyPageProps) {
  const [showJoinInput, setShowJoinInput] = useState(false);
  const [pastedLink, setPastedLink] = useState('');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [deletingCode, setDeletingCode] = useState<string | null>(null);

  const handleCopy = async (record: LocalLinkRecord) => {
    try {
      await navigator.clipboard.writeText(record.shareUrl);
      setCopiedCode(record.shortCode);
      window.setTimeout(() => setCopiedCode(null), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleDelete = async (record: LocalLinkRecord) => {
    setDeletingCode(record.shortCode);
    try {
      await onDeleteLinkRecord(record);
    } finally {
      setDeletingCode(null);
    }
  };

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pastedLink.trim()) return;
    onOpenPastedLink(pastedLink.trim());
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      {/* Centered Hero Lobby (modeled on Foto Bareng 1 .png) */}
      <div className="flex flex-col items-center text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-pink-100 text-[#ec1977]">
          <Users className="h-5 w-5" />
        </span>

        <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-[#171717] sm:text-4xl">
          Photobooth bareng, dari mana saja
        </h1>

        <p className="mt-3 max-w-lg text-sm leading-relaxed text-neutral-600">
          Ambil fotomu di sisi kiri lalu kirim link terenkripsi ke pasanganmu. Pasanganmu bisa melihat gayamu, menyesuaikan pose di sisi kanan, lalu menggabungkan hasilnya menjadi satu frame couple.
        </p>

        {/* Couple Layout Options */}
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          {COUPLE_LAYOUTS.map((item) => {
            const active = item.id === selectedLayoutId;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectLayout(item.id)}
                className={`rounded-full border px-4 py-2 text-xs font-semibold transition ${
                  active
                    ? 'border-[#ec1977] bg-pink-50 text-[#ec1977]'
                    : 'border-neutral-200 bg-white text-neutral-700 hover:border-pink-300'
                }`}
              >
                {item.name}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onStartCoupleCreator}
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#ec1977] px-7 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#d6146a]"
        >
          <Users className="h-4 w-4" />
          Mulai photobooth couple
        </button>

        {/* CARA PAKAI Card (modeled on Foto Bareng 1 .png) */}
        <div className="mt-8 w-full max-w-md rounded-2xl border border-neutral-200 bg-white p-5 text-left shadow-[0_2px_12px_rgba(0,0,0,0.03)]">
          <div className="mb-3 text-[11px] font-bold tracking-wider text-neutral-400 uppercase">
            Cara Pakai
          </div>
          <ol className="space-y-2.5 text-xs text-neutral-700">
            <li className="flex items-start gap-2.5">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-pink-100 text-[11px] font-bold text-[#ec1977]">
                1
              </span>
              <span>Kamu ambil pose di sisi kiri dan buat link undangan terenkripsi</span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-pink-100 text-[11px] font-bold text-[#ec1977]">
                2
              </span>
              <span>Pasanganmu buka link, lihat gayamu (+ Ghost Guide), lalu foto sisi kanan</span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-pink-100 text-[11px] font-bold text-[#ec1977]">
                3
              </span>
              <span>Foto otomatis menyatu — pilih tema frame, unduh, atau kirim balik link hasil</span>
            </li>
          </ol>
        </div>

        {/* Toggleable Paste Link / Code */}
        <div className="mt-5">
          <button
            type="button"
            onClick={() => setShowJoinInput((v) => !v)}
            className="text-xs font-medium text-neutral-500 underline underline-offset-4 hover:text-[#ec1977]"
          >
            Punya link undangan dari pasangan?
          </button>

          {showJoinInput && (
            <form
              onSubmit={handleJoinSubmit}
              className="mt-3 flex w-full max-w-md flex-col gap-2 sm:flex-row"
            >
              <input
                type="text"
                value={pastedLink}
                onChange={(e) => setPastedLink(e.target.value)}
                placeholder="Tempel URL /c/kode#kunci dari pasangan..."
                className="flex-1 rounded-full border border-neutral-300 bg-white px-4 py-2 text-xs text-neutral-800 focus:border-[#ec1977] focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-full bg-neutral-900 px-4 py-2 text-xs font-semibold text-white hover:bg-neutral-800"
              >
                Buka Sesi
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Active Couple Link History */}
      {linkHistory.length > 0 && (
        <div className="mt-10 rounded-2xl border border-neutral-200 bg-white p-5">
          <div className="mb-3 flex items-center gap-2">
            <Link2 className="h-4 w-4 text-[#ec1977]" />
            <h2 className="text-sm font-bold text-[#171717]">
              Riwayat Link Couple Aktif (Browser Ini)
            </h2>
          </div>
          <div className="space-y-2.5">
            {linkHistory.map((item) => (
              <div
                key={item.shortCode}
                className="flex flex-col justify-between gap-2 rounded-xl border border-neutral-200 bg-neutral-50/70 p-3 sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-pink-100 px-2.5 py-0.5 text-[11px] font-bold text-[#b0155a]">
                      {item.kind === 'invite' ? 'Undangan Pose' : 'Link Hasil'}
                    </span>
                    <span className="font-mono-stamp text-xs font-bold text-neutral-800">
                      /c/{item.shortCode}
                    </span>
                    {item.singleUse && (
                      <span className="rounded-full bg-neutral-200 px-2 py-0.5 text-[10px] font-semibold text-neutral-700">
                        Single-use
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-[11px] text-neutral-500">
                    Kedaluwarsa:{' '}
                    {new Date(item.expiresAt).toLocaleString('id-ID', {
                      day: '2-digit',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopy(item)}
                    className="inline-flex items-center gap-1 rounded-full border border-neutral-200 bg-white px-3 py-1.5 text-xs font-semibold text-neutral-700 hover:border-pink-300"
                  >
                    {copiedCode === item.shortCode ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        Disalin
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5 text-[#ec1977]" />
                        Salin
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenLinkRecord(item)}
                    className="rounded-full bg-pink-50 px-3 py-1.5 text-xs font-semibold text-[#ec1977] hover:bg-pink-100"
                  >
                    Buka
                  </button>
                  <button
                    type="button"
                    disabled={deletingCode === item.shortCode}
                    onClick={() => handleDelete(item)}
                    className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Hapus
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
