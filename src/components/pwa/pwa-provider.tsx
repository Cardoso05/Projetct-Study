'use client';

import { useEffect, useCallback } from 'react';
import { cacheFlashcards, cacheResumo, getUnsyncedSessions, markSessionsSynced } from '@/lib/offline/indexed-db';

const VAPID_PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

export function PWAProvider({ children }: { children: React.ReactNode }) {
  const registerPush = useCallback(async () => {
    if (!VAPID_PUBLIC_KEY || typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) return;

      const newSub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
      });
      await fetch('/api/notifications/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(newSub.toJSON()),
      });
    } catch (e) {
      console.warn('Push registration failed:', e);
    }
  }, []);

  const syncOfflineSessions = useCallback(async () => {
    const unsynced = await getUnsyncedSessions();
    if (unsynced.length === 0) return;
    try {
      const res = await fetch('/api/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ offline: unsynced }),
      });
      if (res.ok) {
        const ids = unsynced.map((s) => s.id).filter((id): id is number => id != null);
        await markSessionsSynced(ids);
      }
    } catch (e) {
      console.warn('Background sync failed:', e);
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    let cleanup: (() => void) | undefined;

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.ready.then(async (reg) => {
        await registerPush();
        const regWithSync = reg as ServiceWorkerRegistration & { sync?: { register: (tag: string) => Promise<void> } };
        if (regWithSync.sync?.register) {
          regWithSync.sync.register('sync-sessions').catch(() => {});
        } else {
          window.addEventListener('online', syncOfflineSessions);
          cleanup = () => window.removeEventListener('online', syncOfflineSessions);
        }
      });
    }

    return () => cleanup?.();
  }, [registerPush, syncOfflineSessions]);

  return <>{children}</>;
}

function urlBase64ToUint8Array(base64: string): Uint8Array {
  const padding = '='.repeat((4 - (base64.length % 4)) % 4);
  const base64Url = (base64 + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64Url);
  const out = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i++) out[i] = rawData.charCodeAt(i);
  return out;
}

export function cacheContentForOffline(
  type: 'flashcard' | 'resumo',
  data: Parameters<typeof cacheFlashcards>[0] | Parameters<typeof cacheResumo>[0]
) {
  if (type === 'flashcard') cacheFlashcards(data as Parameters<typeof cacheFlashcards>[0]);
  else cacheResumo(data as Parameters<typeof cacheResumo>[0]);
}
