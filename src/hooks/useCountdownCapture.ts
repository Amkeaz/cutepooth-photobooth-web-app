import { useCallback, useEffect, useRef, useState } from 'react';
import type { CountdownSeconds } from '../types/booth';

interface UseCountdownCaptureOptions {
  totalSlots: number;
  photos: (string | null)[];
  initialTimer?: CountdownSeconds;
  onTimerChange?: (sec: CountdownSeconds) => void;
  onCaptureSlot: (slotIndex: number) => void;
  onBeep: (final?: boolean) => void;
}

export function useCountdownCapture({
  totalSlots,
  photos,
  initialTimer = 3,
  onTimerChange,
  onCaptureSlot,
  onBeep,
}: UseCountdownCaptureOptions) {
  const [countdownSeconds, setCountdownSecondsState] = useState<CountdownSeconds>(initialTimer);
  const [activeSlot, setActiveSlot] = useState<number>(0);
  const [countdownValue, setCountdownValue] = useState<number | null>(null);
  const [isAutoCapturing, setIsAutoCapturing] = useState(false);

  const cancelledRef = useRef(false);
  const timerRef = useRef<number | null>(null);

  const setCountdownSeconds = useCallback(
    (sec: CountdownSeconds) => {
      setCountdownSecondsState(sec);
      onTimerChange?.(sec);
    },
    [onTimerChange]
  );

  const clearActiveTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const stopAutoCapture = useCallback(() => {
    cancelledRef.current = true;
    clearActiveTimer();
    setCountdownValue(null);
    setIsAutoCapturing(false);
  }, [clearActiveTimer]);

  useEffect(() => {
    return () => {
      cancelledRef.current = true;
      clearActiveTimer();
    };
  }, [clearActiveTimer]);

  const runSingleCountdown = useCallback(
    (slotIdx: number): Promise<boolean> => {
      return new Promise((resolve) => {
        clearActiveTimer();
        setActiveSlot(slotIdx);

        if (countdownSeconds === 0) {
          onCaptureSlot(slotIdx);
          resolve(true);
          return;
        }

        let remaining = countdownSeconds;
        setCountdownValue(remaining);
        onBeep(false);

        timerRef.current = window.setInterval(() => {
          if (cancelledRef.current) {
            clearActiveTimer();
            setCountdownValue(null);
            resolve(false);
            return;
          }

          remaining -= 1;
          if (remaining > 0) {
            setCountdownValue(remaining);
            onBeep(remaining === 1);
          } else {
            clearActiveTimer();
            setCountdownValue(null);
            onCaptureSlot(slotIdx);
            resolve(true);
          }
        }, 1000);
      });
    },
    [clearActiveTimer, countdownSeconds, onBeep, onCaptureSlot]
  );

  const startSingleCountdown = useCallback(
    async (slotIdx: number) => {
      if (countdownValue !== null || isAutoCapturing) return;
      cancelledRef.current = false;
      setIsAutoCapturing(true);
      await runSingleCountdown(slotIdx);
      setIsAutoCapturing(false);
    },
    [countdownValue, isAutoCapturing, runSingleCountdown]
  );

  const startNextCapture = useCallback(async () => {
    if (countdownValue !== null || isAutoCapturing) return;
    const firstEmpty = photos.findIndex((p) => !p);
    const target = firstEmpty >= 0 ? firstEmpty : activeSlot;
    await startSingleCountdown(target);
  }, [activeSlot, countdownValue, isAutoCapturing, photos, startSingleCountdown]);

  const startAutoSequence = useCallback(async () => {
    if (countdownValue !== null || isAutoCapturing) return;
    const emptyIndices: number[] = [];
    for (let i = 0; i < totalSlots; i += 1) {
      if (!photos[i]) emptyIndices.push(i);
    }
    const targetIndices = emptyIndices.length > 0 ? emptyIndices : [activeSlot];

    cancelledRef.current = false;
    setIsAutoCapturing(true);

    for (let idx = 0; idx < targetIndices.length; idx += 1) {
      if (cancelledRef.current) break;
      const slot = targetIndices[idx];
      const ok = await runSingleCountdown(slot);
      if (!ok || cancelledRef.current) break;
      if (idx < targetIndices.length - 1) {
        await new Promise((r) => window.setTimeout(r, countdownSeconds === 0 ? 450 : 650));
      }
    }

    setIsAutoCapturing(false);
  }, [activeSlot, countdownSeconds, countdownValue, isAutoCapturing, photos, runSingleCountdown, totalSlots]);

  return {
    countdownSeconds,
    setCountdownSeconds,
    activeSlot,
    setActiveSlot,
    countdownValue,
    isAutoCapturing,
    startSingleCountdown,
    startNextCapture,
    startAutoSequence,
    stopAutoCapture,
  };
}
