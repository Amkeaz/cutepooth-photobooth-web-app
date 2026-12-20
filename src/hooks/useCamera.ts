import { useCallback, useEffect, useRef, useState } from 'react';
import { captureVideoFrame } from '../utils/image';

export interface CameraDeviceOption {
  deviceId: string;
  label: string;
}

export interface UseCameraResult {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  isReady: boolean;
  isLoading: boolean;
  error: string | null;
  mirrored: boolean;
  setMirrored: (value: boolean) => void;
  facingMode: 'user' | 'environment';
  switchCamera: () => void;
  devices: CameraDeviceOption[];
  selectedDeviceId: string;
  selectDevice: (deviceId: string) => void;
  soundEnabled: boolean;
  setSoundEnabled: (value: boolean) => void;
  flashActive: boolean;
  triggerFlash: () => void;
  playShutterSound: () => void;
  playBeepSound: (final?: boolean) => void;
  capturePhoto: (aspectRatio: number) => string | null;
  retryCamera: () => void;
}

export function useCamera(): UseCameraResult {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const [isReady, setIsReady] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mirrored, setMirrored] = useState(true);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [devices, setDevices] = useState<CameraDeviceOption[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [flashActive, setFlashActive] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsReady(false);
  }, []);

  const refreshDevices = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    try {
      const list = await navigator.mediaDevices.enumerateDevices();
      const videoInputs = list
        .filter((d) => d.kind === 'videoinput')
        .map((d, idx) => ({
          deviceId: d.deviceId,
          label: d.label || `Kamera ${idx + 1}`,
        }));
      setDevices(videoInputs);
      if (videoInputs.length > 0) {
        setSelectedDeviceId((prev) => {
          if (prev && videoInputs.some((d) => d.deviceId === prev)) return prev;
          return videoInputs[0].deviceId;
        });
      }
    } catch {
      // Ignore enumerateDevices errors
    }
  }, []);

  const attachAndPlayStream = useCallback(async (stream: MediaStream): Promise<boolean> => {
    const video = videoRef.current;
    if (!video) return false;

    video.muted = true;
    video.playsInline = true;
    video.srcObject = stream;

    await new Promise<void>((resolve) => {
      if (video.readyState >= 1 && video.videoWidth > 0) {
        resolve();
        return;
      }
      const timeout = window.setTimeout(() => resolve(), 2500);
      const onReady = () => {
        window.clearTimeout(timeout);
        video.removeEventListener('loadedmetadata', onReady);
        video.removeEventListener('canplay', onReady);
        resolve();
      };
      video.addEventListener('loadedmetadata', onReady);
      video.addEventListener('canplay', onReady);
    });

    try {
      await video.play();
    } catch {
      // Autoplay might be blocked until user interaction
    }

    return video.videoWidth > 0 && video.videoHeight > 0;
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function requestStreamWithFallback(): Promise<MediaStream> {
      const attempts: MediaStreamConstraints[] = [];
      if (selectedDeviceId) {
        attempts.push({
          video: {
            deviceId: { exact: selectedDeviceId },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });
        attempts.push({
          video: { deviceId: { exact: selectedDeviceId } },
          audio: false,
        });
      } else {
        attempts.push({
          video: {
            facingMode: { ideal: facingMode },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });
      }
      // Final broadest fallback for laptops/USB cams that reject ideal constraints
      attempts.push({ video: true, audio: false });

      let lastErr: unknown = null;
      for (const constraints of attempts) {
        try {
          return await navigator.mediaDevices.getUserMedia(constraints);
        } catch (err) {
          lastErr = err;
          if (err instanceof DOMException && err.name === 'NotAllowedError') {
            throw err;
          }
        }
      }
      throw lastErr;
    }

    async function initCamera() {
      stopStream();
      setIsLoading(true);
      setError(null);

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setError(
          'Browser ini tidak mendukung akses kamera. Pastikan halaman dibuka lewat localhost atau HTTPS, atau gunakan Unggah Foto.'
        );
        setIsLoading(false);
        return;
      }

      try {
        const stream = await requestStreamWithFallback();

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;

        // Track which real deviceId was opened and populate full camera labels
        const activeTrack = stream.getVideoTracks()[0];
        const settings = activeTrack?.getSettings();
        if (settings?.deviceId && !selectedDeviceId) {
          setSelectedDeviceId(settings.deviceId);
        }
        void refreshDevices();

        const hasFrames = await attachAndPlayStream(stream);
        if (!cancelled) {
          setIsReady(hasFrames || Boolean(activeTrack));
          if (!hasFrames) {
            setError(
              'Kamera terhubung tetapi tidak mengirim gambar (mungkin virtual camera atau tertutup). Coba pilih kamera lain di bawah atau gunakan Unggah Foto.'
            );
          }
        }
      } catch (err) {
        if (!cancelled) {
          if (err instanceof DOMException && err.name === 'NotAllowedError') {
            setError(
              'Izin kamera ditolak oleh browser. Klik ikon gembok/kamera di address bar lalu pilih Izinkan, kemudian tekan Coba Lagi.'
            );
          } else if (err instanceof DOMException && err.name === 'NotReadableError') {
            setError(
              'Kamera sedang dipakai aplikasi lain (mis. Zoom, Discord, Meet, atau OBS). Tutup aplikasi tersebut lalu tekan Coba Lagi.'
            );
          } else if (err instanceof DOMException && err.name === 'NotFoundError') {
            setError(
              'Kamera tidak ditemukan di perangkat ini. Pastikan webcam terpasang atau gunakan Unggah Foto.'
            );
          } else {
            setError(
              'Kamera gagal diakses. Tekan Coba Lagi, pilih kamera lain, atau gunakan Unggah Foto.'
            );
          }
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void initCamera();

    return () => {
      cancelled = true;
      stopStream();
    };
  }, [attachAndPlayStream, facingMode, refreshDevices, retryCount, selectedDeviceId, stopStream]);

  // Re-attach live stream if videoRef node changes
  useEffect(() => {
    const video = videoRef.current;
    const stream = streamRef.current;
    if (video && stream && video.srcObject !== stream) {
      video.srcObject = stream;
      void video.play().catch(() => undefined);
    }
  });

  const switchCamera = useCallback(() => {
    if (devices.length > 1) {
      const idx = devices.findIndex((d) => d.deviceId === selectedDeviceId);
      const nextDevice = devices[(idx + 1) % devices.length];
      setSelectedDeviceId(nextDevice.deviceId);
      return;
    }
    setFacingMode((prev) => {
      const next = prev === 'user' ? 'environment' : 'user';
      setMirrored(next === 'user');
      return next;
    });
  }, [devices, selectedDeviceId]);

  const selectDevice = useCallback((deviceId: string) => {
    setSelectedDeviceId(deviceId);
  }, []);

  const retryCamera = useCallback(() => {
    setRetryCount((c) => c + 1);
  }, []);

  const getAudioContext = useCallback((): AudioContext | null => {
    if (!soundEnabled) return null;
    try {
      if (!audioCtxRef.current) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) audioCtxRef.current = new AudioCtx();
      }
      if (audioCtxRef.current?.state === 'suspended') {
        void audioCtxRef.current.resume();
      }
      return audioCtxRef.current;
    } catch {
      return null;
    }
  }, [soundEnabled]);

  const playBeepSound = useCallback(
    (final = false) => {
      const ctx = getAudioContext();
      if (!ctx) return;
      try {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = final ? 980 : 660;
        gain.gain.setValueAtTime(0.08, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.12);
      } catch {
        // Ignore audio errors
      }
    },
    [getAudioContext]
  );

  const playShutterSound = useCallback(() => {
    const ctx = getAudioContext();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1200, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(220, ctx.currentTime + 0.08);
      gain.gain.setValueAtTime(0.18, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.09);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.09);
    } catch {
      // Ignore audio errors
    }
  }, [getAudioContext]);

  const triggerFlash = useCallback(() => {
    setFlashActive(true);
    window.setTimeout(() => setFlashActive(false), 380);
  }, []);

  const capturePhoto = useCallback(
    (aspectRatio: number): string | null => {
      const video = videoRef.current;
      if (!video || !isReady || video.videoWidth === 0) return null;
      triggerFlash();
      playShutterSound();
      return captureVideoFrame(video, aspectRatio, mirrored);
    },
    [isReady, mirrored, playShutterSound, triggerFlash]
  );

  return {
    videoRef,
    isReady,
    isLoading,
    error,
    mirrored,
    setMirrored,
    facingMode,
    switchCamera,
    devices,
    selectedDeviceId,
    selectDevice,
    soundEnabled,
    setSoundEnabled,
    flashActive,
    triggerFlash,
    playShutterSound,
    playBeepSound,
    capturePhoto,
    retryCamera,
  };
}
