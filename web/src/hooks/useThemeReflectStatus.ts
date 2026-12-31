import { storeAdminFlash } from '@/lib/adminFlash';
import {
  fetchThemeReflectStatus,
  type ThemeReflectPhase,
  type ThemeReflectStatus,
} from '@/lib/themeReflectApi';
import { useCallback, useEffect, useRef, useState } from 'react';

const POLL_INTERVAL_MS = 2500;

/**
 * 反映成功時に管理 flash を出す（running 遷移または直前の startPolling 後）
 *
 * @param status 現在の反映状態
 * @param prevPhase 直前の phase
 * @param awaitingResult startPolling 後に結果待ちか
 */
function maybeFlashReflectSuccess(
  status: ThemeReflectStatus,
  prevPhase: ThemeReflectPhase | null,
  awaitingResult: boolean,
): void {
  if (status.phase !== 'success' || prevPhase === 'success') {
    return;
  }

  if (prevPhase !== 'running' && !awaitingResult) {
    return;
  }

  const message = status.operatorMessage.trim();
  if (message === '') {
    return;
  }

  storeAdminFlash(message, 'success');
}

/**
 * テーマ反映状態の取得とポーリング
 */
export function useThemeReflectStatus(enabled = true) {
  const [status, setStatus] = useState<ThemeReflectStatus | null>(null);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState<string | null>(null);
  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const prevPhaseRef = useRef<ThemeReflectPhase | null>(null);
  const awaitingResultRef = useRef(false);

  const clearPollTimer = useCallback(() => {
    if (pollTimerRef.current !== null) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  }, []);

  const refresh = useCallback(async () => {
    if (!enabled) {
      return;
    }

    try {
      const next = await fetchThemeReflectStatus();
      setStatus(next);
      setError(null);
    } catch {
      setError('load_failed');
    } finally {
      setLoading(false);
    }
  }, [enabled]);

  const startPolling = useCallback(() => {
    awaitingResultRef.current = true;
    clearPollTimer();
    void refresh();
    pollTimerRef.current = setInterval(() => {
      void refresh();
    }, POLL_INTERVAL_MS);
  }, [clearPollTimer, refresh]);

  useEffect(() => {
    if (!enabled) {
      setLoading(false);
      clearPollTimer();

      return;
    }

    void refresh();

    return () => {
      clearPollTimer();
    };
  }, [enabled, refresh, clearPollTimer]);

  useEffect(() => {
    if (!enabled || status?.phase !== 'running') {
      return;
    }

    clearPollTimer();
    pollTimerRef.current = setInterval(() => {
      void refresh();
    }, POLL_INTERVAL_MS);

    return () => {
      clearPollTimer();
    };
  }, [enabled, status?.phase, refresh, clearPollTimer]);

  useEffect(() => {
    if (status === null) {
      return;
    }

    maybeFlashReflectSuccess(
      status,
      prevPhaseRef.current,
      awaitingResultRef.current,
    );

    if (status.phase === 'success' || status.phase === 'failed') {
      awaitingResultRef.current = false;
    }

    prevPhaseRef.current = status.phase;
  }, [status]);

  return {
    status,
    loading,
    error,
    refresh,
    startPolling,
    isReflecting: status?.phase === 'running',
  };
}
