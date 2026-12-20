import { Loader2, ShieldOff } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { CameraBooth } from './components/CameraBooth';
import { CoupleLobbyPage } from './components/CoupleLobbyPage';
import { CoupleSplitStudio } from './components/CoupleSplitStudio';
import { CustomizePage } from './components/CustomizePage';
import { HomePage } from './components/HomePage';
import { ImportFrameModal } from './components/ImportFrameModal';
import { Navbar, type NavRoute } from './components/Navbar';
import { ShareLinkModal } from './components/ShareLinkModal';
import { TemplatesPage } from './components/TemplatesPage';
import { FRAME_PRESETS } from './config/frames';
import { getLayoutConfig } from './config/layouts';
import {
  clearPersistedPhotos,
  loadPersistedBoothState,
  savePersistedCustomize,
  savePersistedLayout,
  savePersistedPhotos,
  savePersistedTimer,
} from './services/boothStorage';
import {
  deleteCustomFrame,
  loadCustomFrames,
  saveCustomFrame,
} from './services/customFrames';
import {
  loadLocalLinkHistory,
  removeLocalLinkRecord,
  saveLocalLinkRecord,
} from './services/localLinks';
import {
  consumeSingleUseSession,
  createCoupleSession,
  deleteCoupleSession,
  getCoupleSession,
} from './services/sessionStore';
import type {
  CountdownSeconds,
  CoupleLayoutId,
  CustomizeState,
  EncryptedCouplePayload,
  FramePreset,
  LayoutId,
  LocalLinkRecord,
  SessionKind,
  SoloLayoutId,
} from './types/booth';
import {
  decryptPayload,
  encryptPayload,
  generateDeleteToken,
  generateSecretKey,
  generateShortCode,
  sha256Hex,
} from './utils/crypto';

type AppView =
  | { screen: 'home' }
  | { screen: 'templates' }
  | { screen: 'capture' }
  | { screen: 'customize' }
  | { screen: 'couple-lobby' }
  | { screen: 'couple-creator-studio' }
  | { screen: 'couple-creator-customize' }
  | { screen: 'loading-link' }
  | { screen: 'link-error'; message: string }
  | {
      screen: 'partner-studio';
      inviteShortCode: string;
      inviteSingleUse: boolean;
    }
  | {
      screen: 'partner-customize';
      inviteShortCode: string;
      inviteSingleUse: boolean;
    }
  | { screen: 'couple-result' };

function makeEmptySlots(count: number): (string | null)[] {
  return Array.from({ length: count }, () => null);
}

function normalizeSlots(existing: (string | null)[], count: number): (string | null)[] {
  return Array.from({ length: count }, (_, idx) => existing[idx] ?? null);
}

function parseCoupleInput(rawUrlOrPath: string): { shortCode: string; secretKey: string } | null {
  try {
    const url = rawUrlOrPath.startsWith('http')
      ? new URL(rawUrlOrPath)
      : new URL(rawUrlOrPath, window.location.origin);
    const pathMatch = url.pathname.match(/^\/c\/([a-z0-9_-]+)$/i);
    const queryCode = url.searchParams.get('c');
    const shortCode = pathMatch?.[1] ?? queryCode;
    if (!shortCode) return null;
    const rawHash = url.hash.replace(/^#/, '');
    const secretKey = rawHash.startsWith('key=') ? rawHash.slice(4) : rawHash;
    return { shortCode, secretKey };
  } catch {
    return null;
  }
}

function isValidFrameId(id: string | null): id is string {
  return Boolean(id && FRAME_PRESETS.some((f) => f.id === id));
}

export function App() {
  const initialPersisted = loadPersistedBoothState();
  const initialSoloLayout: SoloLayoutId = initialPersisted.layoutId.startsWith('solo-')
    ? (initialPersisted.layoutId as SoloLayoutId)
    : 'solo-strip';

  const [soloLayoutId, setSoloLayoutId] = useState<SoloLayoutId>(initialSoloLayout);
  const [coupleLayoutId, setCoupleLayoutId] = useState<CoupleLayoutId>('couple-duo');
  const [timerSeconds, setTimerSeconds] = useState<CountdownSeconds>(
    initialPersisted.timerSeconds
  );
  const [customize, setCustomize] = useState<CustomizeState>(initialPersisted.customize);

  const [soloPhotos, setSoloPhotos] = useState<(string | null)[]>(() =>
    normalizeSlots(
      initialPersisted.photos,
      getLayoutConfig(initialSoloLayout).slotsPerPerson
    )
  );
  const [creatorPhotos, setCreatorPhotos] = useState<(string | null)[]>(() => makeEmptySlots(1));
  const [partnerPhotos, setPartnerPhotos] = useState<(string | null)[]>(() => makeEmptySlots(1));
  const [view, setView] = useState<AppView>({ screen: 'home' });

  const [linkHistory, setLinkHistory] = useState<LocalLinkRecord[]>(() =>
    loadLocalLinkHistory()
  );
  const [customFrames, setCustomFrames] = useState<FramePreset[]>(() =>
    loadCustomFrames()
  );
  const [importFrameOpen, setImportFrameOpen] = useState(false);

  // Share Modal State
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [shareKind, setShareKind] = useState<SessionKind>('invite');
  const [singleUse, setSingleUse] = useState(true);
  const [isGeneratingLink, setIsGeneratingLink] = useState(false);
  const [shareError, setShareError] = useState<string | null>(null);
  const [generatedRecord, setGeneratedRecord] = useState<LocalLinkRecord | null>(null);

  const soloLayout = getLayoutConfig(soloLayoutId);
  const coupleLayout = getLayoutConfig(coupleLayoutId);

  const updateCustomize = useCallback((next: CustomizeState, syncUrl = false) => {
    setCustomize(next);
    savePersistedCustomize(next);
    if (syncUrl && (window.location.pathname === '/customize' || window.location.pathname === '/capture')) {
      const url = new URL(window.location.href);
      url.searchParams.set('templateId', next.frameId);
      window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
    }
  }, []);

  const openCoupleSession = useCallback(async (shortCode: string, secretKey: string) => {
    if (!secretKey) {
      setView({
        screen: 'link-error',
        message: 'Kunci dekripsi tidak ditemukan di URL. Pastikan menyalin link secara utuh.',
      });
      return;
    }

    setView({ screen: 'loading-link' });
    try {
      const session = await getCoupleSession(shortCode);
      if (!session) {
        setView({
          screen: 'link-error',
          message:
            'Link couple ini sudah kedaluwarsa, sudah terpakai (single-use), atau sudah dihapus.',
        });
        return;
      }

      const payload = await decryptPayload(session.encryptedPayload, secretKey);
      const targetLayout = getLayoutConfig(payload.layoutId);

      setCoupleLayoutId(payload.layoutId);
      setCustomize((prev) => ({
        ...prev,
        frameId: payload.frameId,
        bgColorOverride: payload.customization?.bgColorOverride ?? null,
        patternOverride: payload.customization?.patternOverride ?? null,
        filterId: payload.customization?.filterId ?? 'normal',
        bottomText: payload.customization?.bottomText ?? 'cutepooth ♡ couple',
        showDateStamp: payload.customization?.showDateStamp ?? true,
      }));
      setCreatorPhotos(payload.creatorPhotos);

      if (payload.kind === 'result' && payload.partnerPhotos) {
        setPartnerPhotos(payload.partnerPhotos);
        setView({ screen: 'couple-result' });
      } else {
        setPartnerPhotos(makeEmptySlots(targetLayout.slotsPerPerson));
        setView({
          screen: 'partner-studio',
          inviteShortCode: session.shortCode,
          inviteSingleUse: session.singleUse,
        });
      }
    } catch (err) {
      setView({
        screen: 'link-error',
        message:
          err instanceof Error
            ? `Gagal membuka sesi couple: ${err.message}`
            : 'Link tidak valid atau kunci dekripsi salah.',
      });
    }
  }, []);

  const syncFromCurrentUrl = useCallback(() => {
    const coupleParsed = parseCoupleInput(window.location.href);
    if (coupleParsed) {
      void openCoupleSession(coupleParsed.shortCode, coupleParsed.secretKey);
      return;
    }

    const params = new URLSearchParams(window.location.search);
    const qpTemplate = params.get('templateId');
    if (isValidFrameId(qpTemplate)) {
      setCustomize((prev) => {
        const next = { ...prev, frameId: qpTemplate };
        savePersistedCustomize(next);
        return next;
      });
    }

    const qpLayout = params.get('layout') as SoloLayoutId | null;
    if (qpLayout && qpLayout.startsWith('solo-')) {
      const cfg = getLayoutConfig(qpLayout);
      setSoloLayoutId(qpLayout);
      savePersistedLayout(qpLayout);
      setSoloPhotos((prev) => normalizeSlots(prev, cfg.slotsPerPerson));
    }

    const pathname = window.location.pathname;
    if (pathname === '/templates') {
      setView({ screen: 'templates' });
    } else if (pathname === '/capture') {
      setView({ screen: 'capture' });
    } else if (pathname === '/customize') {
      setView({ screen: 'customize' });
    } else if (pathname === '/couple/studio') {
      setView({ screen: 'couple-creator-studio' });
    } else if (pathname === '/couple') {
      setView({ screen: 'couple-lobby' });
    } else {
      setView({ screen: 'home' });
    }
  }, [openCoupleSession]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [view.screen]);

  useEffect(() => {
    syncFromCurrentUrl();
    const onPopState = () => syncFromCurrentUrl();
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [syncFromCurrentUrl]);

  const navigateTo = (route: NavRoute, templateIdOverride?: string) => {
    const targetTemplate = templateIdOverride ?? customize.frameId;
    if (templateIdOverride) {
      updateCustomize({ ...customize, frameId: templateIdOverride });
    }

    if (route === 'home') {
      window.history.pushState({}, '', '/');
      setView({ screen: 'home' });
    } else if (route === 'templates') {
      window.history.pushState({}, '', '/templates');
      setView({ screen: 'templates' });
    } else if (route === 'capture') {
      window.history.pushState(
        {},
        '',
        `/capture?templateId=${encodeURIComponent(targetTemplate)}`
      );
      setView({ screen: 'capture' });
    } else if (route === 'customize') {
      window.history.pushState(
        {},
        '',
        `/customize?templateId=${encodeURIComponent(targetTemplate)}`
      );
      setView({ screen: 'customize' });
    } else if (route === 'couple') {
      window.history.pushState({}, '', '/couple');
      setView({ screen: 'couple-lobby' });
    }
  };

  const handleSelectSoloLayout = (nextId: LayoutId) => {
    const soloId = nextId as SoloLayoutId;
    const cfg = getLayoutConfig(soloId);
    setSoloLayoutId(soloId);
    savePersistedLayout(soloId);
    const resized = makeEmptySlots(cfg.slotsPerPerson);
    setSoloPhotos(resized);
    savePersistedPhotos(resized);
  };

  const handleSelectCoupleLayout = (nextId: LayoutId) => {
    const coupleId = nextId as CoupleLayoutId;
    const cfg = getLayoutConfig(coupleId);
    setCoupleLayoutId(coupleId);
    setCreatorPhotos(makeEmptySlots(cfg.slotsPerPerson));
    setPartnerPhotos(makeEmptySlots(cfg.slotsPerPerson));
  };

  const handleSoloPhotosChange = (next: (string | null)[]) => {
    setSoloPhotos(next);
    savePersistedPhotos(next);
  };

  const handleTimerChange = (sec: CountdownSeconds) => {
    setTimerSeconds(sec);
    savePersistedTimer(sec);
  };

  const handleResetAndGoHome = () => {
    clearPersistedPhotos();
    setSoloPhotos(makeEmptySlots(soloLayout.slotsPerPerson));
    setCreatorPhotos(makeEmptySlots(coupleLayout.slotsPerPerson));
    setPartnerPhotos(makeEmptySlots(coupleLayout.slotsPerPerson));
    navigateTo('home');
  };

  const openShareModal = (kind: SessionKind) => {
    setShareKind(kind);
    setShareError(null);
    setGeneratedRecord(null);
    setShareModalOpen(true);
  };

  const createInviteFromPhotos = async (
    targetLayoutId: CoupleLayoutId,
    photosToSend: string[],
    targetKind: SessionKind,
    partnerPhotosToSend?: string[]
  ): Promise<LocalLinkRecord> => {
    const payload: EncryptedCouplePayload = {
      version: 1,
      kind: targetKind,
      layoutId: targetLayoutId,
      frameId: customize.frameId,
      creatorPhotos: photosToSend,
      partnerPhotos: partnerPhotosToSend,
      customization: {
        bgColorOverride: customize.bgColorOverride,
        patternOverride: customize.patternOverride,
        filterId: customize.filterId,
        bottomText: customize.bottomText,
        showDateStamp: customize.showDateStamp,
      },
      createdAt: Date.now(),
    };

    const shortCode = generateShortCode(10);
    const secretKey = generateSecretKey();
    const deleteToken = generateDeleteToken();
    const deleteTokenHash = await sha256Hex(deleteToken);
    const encryptedPayload = await encryptPayload(payload, secretKey);

    const useSingleUse = targetKind === 'invite' ? singleUse : false;
    const { expiresAt } = await createCoupleSession({
      shortCode,
      kind: targetKind,
      encryptedPayload,
      deleteTokenHash,
      singleUse: useSingleUse,
    });

    if (
      targetKind === 'result' &&
      view.screen === 'partner-customize' &&
      view.inviteSingleUse
    ) {
      await consumeSingleUseSession(view.inviteShortCode);
    }

    const shareUrl = `${window.location.origin}/c/${shortCode}#${secretKey}`;
    const record: LocalLinkRecord = {
      shortCode,
      kind: targetKind,
      layoutId: targetLayoutId,
      deleteToken,
      shareUrl,
      singleUse: useSingleUse,
      expiresAt,
      createdAt: new Date().toISOString(),
    };

    setLinkHistory(saveLocalLinkRecord(record));
    setGeneratedRecord(record);
    return record;
  };

  const handleGenerateShareLink = async () => {
    setIsGeneratingLink(true);
    setShareError(null);
    try {
      // Allow sharing straight from Solo /customize by mapping slot count to a Couple layout
      if (view.screen === 'customize' && shareKind === 'invite') {
        const validSolo = soloPhotos.filter((p): p is string => Boolean(p));
        if (validSolo.length === 0) {
          throw new Error('Ambil atau unggah minimal 1 foto terlebih dahulu.');
        }
        const mappedCoupleLayout: CoupleLayoutId =
          validSolo.length === 1
            ? 'couple-duo'
            : validSolo.length === 2
              ? 'couple-grid'
              : 'couple-strip';
        const sliced =
          mappedCoupleLayout === 'couple-strip'
            ? validSolo.slice(0, 4)
            : mappedCoupleLayout === 'couple-grid'
              ? validSolo.slice(0, 2)
              : validSolo.slice(0, 1);
        await createInviteFromPhotos(mappedCoupleLayout, sliced, 'invite');
        return;
      }

      const validCreator = creatorPhotos.filter((p): p is string => Boolean(p));
      if (validCreator.length !== coupleLayout.slotsPerPerson) {
        throw new Error('Lengkapi semua foto terlebih dahulu.');
      }

      const validPartner =
        shareKind === 'result'
          ? partnerPhotos.filter((p): p is string => Boolean(p))
          : undefined;

      if (
        shareKind === 'result' &&
        (!validPartner || validPartner.length !== coupleLayout.slotsPerPerson)
      ) {
        throw new Error('Foto pasangan belum lengkap.');
      }

      await createInviteFromPhotos(
        coupleLayout.id as CoupleLayoutId,
        validCreator,
        shareKind,
        validPartner
      );
    } catch (err) {
      setShareError(err instanceof Error ? err.message : 'Gagal membuat link couple.');
    } finally {
      setIsGeneratingLink(false);
    }
  };

  const handleDeleteLinkRecord = async (record: LocalLinkRecord) => {
    const tokenHash = await sha256Hex(record.deleteToken);
    await deleteCoupleSession(record.shortCode, tokenHash);
    setLinkHistory(removeLocalLinkRecord(record.shortCode));
    if (generatedRecord?.shortCode === record.shortCode) {
      setGeneratedRecord(null);
    }
  };

  const handleSaveCustomFrame = (frame: FramePreset) => {
    const next = saveCustomFrame(frame);
    setCustomFrames(next);
    updateCustomize({
      ...customize,
      frameId: frame.id,
      bgColorOverride: null,
      patternOverride: null,
    });
  };

  const handleDeleteCustomFrame = (frameId: string) => {
    const next = deleteCustomFrame(frameId);
    setCustomFrames(next);
    if (customize.frameId === frameId) {
      updateCustomize({
        ...customize,
        frameId: FRAME_PRESETS[0].id,
      });
    }
  };

  const handleOpenLinkRecord = (record: LocalLinkRecord) => {
    const url = new URL(record.shareUrl);
    window.history.pushState({}, '', `${url.pathname}${url.hash}`);
    syncFromCurrentUrl();
  };

  const handleOpenPastedLink = (rawInput: string) => {
    const parsed = parseCoupleInput(rawInput);
    if (!parsed) {
      setView({
        screen: 'link-error',
        message: 'Format link tidak valid. Tempel link penuh seperti /c/kode#kunci.',
      });
      return;
    }
    window.history.pushState({}, '', `/c/${parsed.shortCode}#${parsed.secretKey}`);
    void openCoupleSession(parsed.shortCode, parsed.secretKey);
  };

  const activeNavRoute: NavRoute =
    view.screen === 'templates'
      ? 'templates'
      : view.screen === 'capture'
        ? 'capture'
        : view.screen === 'customize'
          ? 'customize'
          : view.screen.startsWith('couple') || view.screen.startsWith('partner')
            ? 'couple'
            : 'home';

  const soloReady = soloPhotos.filter(Boolean).length === soloLayout.slotsPerPerson;

  return (
    <div className="min-h-screen bg-white text-[#171717]">
      <Navbar
        activeRoute={activeNavRoute}
        canOpenCustomize={soloReady}
        onNavigate={(route) => navigateTo(route)}
      />

      <main>
        {view.screen === 'home' && (
          <HomePage
            customFrames={customFrames}
            onStartCapture={(templateId) => navigateTo('capture', templateId)}
            onNavigate={(route) => navigateTo(route)}
          />
        )}

        {view.screen === 'templates' && (
          <TemplatesPage
            selectedTemplateId={customize.frameId}
            customFrames={customFrames}
            onSelectTemplate={(templateId) => navigateTo('capture', templateId)}
            onOpenImportFrame={() => setImportFrameOpen(true)}
            onDeleteCustomFrame={handleDeleteCustomFrame}
          />
        )}

        {view.screen === 'capture' && (
          <CameraBooth
            layout={soloLayout}
            selectedTemplateId={customize.frameId}
            customFrames={customFrames}
            initialTimer={timerSeconds}
            photos={soloPhotos}
            onSelectLayout={handleSelectSoloLayout}
            onTimerChange={handleTimerChange}
            onPhotosChange={handleSoloPhotosChange}
            onOpenTemplates={() => navigateTo('templates')}
            onOpenCouple={() => navigateTo('couple')}
            onProceed={() => navigateTo('customize')}
          />
        )}

        {view.screen === 'customize' && (
          <CustomizePage
            layout={soloLayout}
            customize={customize}
            customFrames={customFrames}
            onCustomizeChange={(next) => updateCustomize(next, true)}
            onOpenImportFrame={() => setImportFrameOpen(true)}
            creatorPhotos={soloPhotos}
            actionMode="solo"
            onBackToCapture={() => navigateTo('capture')}
            onOpenShareModal={() => openShareModal('invite')}
            onStartNew={handleResetAndGoHome}
          />
        )}

        {view.screen === 'couple-lobby' && (
          <CoupleLobbyPage
            selectedLayoutId={coupleLayoutId}
            onSelectLayout={handleSelectCoupleLayout}
            onStartCoupleCreator={() => {
              setCreatorPhotos(makeEmptySlots(coupleLayout.slotsPerPerson));
              window.history.pushState({}, '', '/couple/studio');
              setView({ screen: 'couple-creator-studio' });
            }}
            onOpenPastedLink={handleOpenPastedLink}
            linkHistory={linkHistory}
            onDeleteLinkRecord={handleDeleteLinkRecord}
            onOpenLinkRecord={handleOpenLinkRecord}
          />
        )}

        {view.screen === 'couple-creator-studio' && (
          <CoupleSplitStudio
            role="creator"
            layout={coupleLayout}
            selectedTemplateId={customize.frameId}
            customFrames={customFrames}
            initialTimer={timerSeconds}
            creatorPhotos={creatorPhotos}
            inviteRecord={generatedRecord?.kind === 'invite' ? generatedRecord : null}
            isCreatingInvite={isGeneratingLink}
            inviteError={shareError}
            singleUse={singleUse}
            onSingleUseChange={setSingleUse}
            onCreateInviteLink={handleGenerateShareLink}
            onDeleteInviteRecord={handleDeleteLinkRecord}
            onTimerChange={handleTimerChange}
            onPhotosChange={setCreatorPhotos}
            onExit={() => navigateTo('couple')}
            onProceed={() => setView({ screen: 'couple-creator-customize' })}
          />
        )}

        {view.screen === 'couple-creator-customize' && (
          <CustomizePage
            layout={coupleLayout}
            customize={customize}
            customFrames={customFrames}
            onCustomizeChange={(next) => updateCustomize(next)}
            onOpenImportFrame={() => setImportFrameOpen(true)}
            creatorPhotos={creatorPhotos}
            actionMode="creator-invite"
            onBackToCapture={() => setView({ screen: 'couple-creator-studio' })}
            onOpenShareModal={() => openShareModal('invite')}
            onStartNew={handleResetAndGoHome}
          />
        )}

        {view.screen === 'loading-link' && (
          <div className="mx-auto my-16 flex max-w-md flex-col items-center justify-center rounded-2xl border border-neutral-200 bg-white p-10 text-center">
            <Loader2 className="h-8 w-8 animate-spin text-[#ec1977]" />
            <h2 className="mt-4 text-base font-bold text-[#171717]">
              Mendekripsi Sesi Couple...
            </h2>
            <p className="mt-1 text-xs text-neutral-500">
              Foto sedang dibuka secara aman di perangkatmu.
            </p>
          </div>
        )}

        {view.screen === 'link-error' && (
          <div className="mx-auto my-16 flex max-w-md flex-col items-center justify-center rounded-2xl border border-neutral-200 bg-white p-8 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-100 text-rose-600">
              <ShieldOff className="h-6 w-6" />
            </span>
            <h2 className="mt-4 text-lg font-bold text-[#171717]">
              Link Tidak Dapat Dibuka
            </h2>
            <p className="mt-2 text-sm text-neutral-600">{view.message}</p>
            <button
              type="button"
              onClick={handleResetAndGoHome}
              className="mt-5 rounded-full bg-[#ec1977] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#d6146a]"
            >
              Kembali ke Beranda
            </button>
          </div>
        )}

        {view.screen === 'partner-studio' && (
          <CoupleSplitStudio
            role="partner"
            layout={coupleLayout}
            selectedTemplateId={customize.frameId}
            customFrames={customFrames}
            initialTimer={timerSeconds}
            creatorPhotos={creatorPhotos}
            partnerPhotos={partnerPhotos}
            onTimerChange={handleTimerChange}
            onPhotosChange={setPartnerPhotos}
            onExit={handleResetAndGoHome}
            onProceed={() =>
              setView({
                screen: 'partner-customize',
                inviteShortCode: view.inviteShortCode,
                inviteSingleUse: view.inviteSingleUse,
              })
            }
          />
        )}

        {view.screen === 'partner-customize' && (
          <CustomizePage
            layout={coupleLayout}
            customize={customize}
            customFrames={customFrames}
            onCustomizeChange={(next) => updateCustomize(next)}
            onOpenImportFrame={() => setImportFrameOpen(true)}
            creatorPhotos={creatorPhotos}
            partnerPhotos={partnerPhotos}
            actionMode="partner-result"
            onBackToCapture={() =>
              setView({
                screen: 'partner-studio',
                inviteShortCode: view.inviteShortCode,
                inviteSingleUse: view.inviteSingleUse,
              })
            }
            onOpenShareModal={() => openShareModal('result')}
            onStartNew={handleResetAndGoHome}
          />
        )}

        {view.screen === 'couple-result' && (
          <CustomizePage
            layout={coupleLayout}
            customize={customize}
            customFrames={customFrames}
            onCustomizeChange={(next) => updateCustomize(next)}
            onOpenImportFrame={() => setImportFrameOpen(true)}
            creatorPhotos={creatorPhotos}
            partnerPhotos={partnerPhotos}
            actionMode="couple-result-view"
            onStartNew={handleResetAndGoHome}
          />
        )}
      </main>

      <ShareLinkModal
        isOpen={shareModalOpen}
        kind={shareKind}
        isGenerating={isGeneratingLink}
        error={shareError}
        record={generatedRecord}
        singleUse={singleUse}
        onSingleUseChange={setSingleUse}
        onGenerate={handleGenerateShareLink}
        onDeleteNow={handleDeleteLinkRecord}
        onClose={() => setShareModalOpen(false)}
      />

      <ImportFrameModal
        isOpen={importFrameOpen}
        onClose={() => setImportFrameOpen(false)}
        onSaveFrame={handleSaveCustomFrame}
      />
    </div>
  );
}

export default App;
