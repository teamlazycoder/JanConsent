import { useState, useEffect, useCallback } from 'react';

const QUEUE_KEY = 'jc_offline_queue';

function getQueue() {
  try {
    return JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]');
  } catch {
    return [];
  }
}

function saveQueue(queue) {
  localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
}

/**
 * Manages an offline action queue that syncs when connectivity is restored.
 */
export function useOfflineSync() {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [queue, setQueue] = useState(getQueue());
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    const goOnline = () => setIsOnline(true);
    const goOffline = () => setIsOnline(false);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  // Auto-sync when coming back online
  useEffect(() => {
    if (isOnline && queue.length > 0) {
      syncQueue();
    }
  }, [isOnline]);

  const enqueue = useCallback((action) => {
    const entry = { ...action, id: Date.now(), queuedAt: new Date().toISOString() };
    const next = [...getQueue(), entry];
    saveQueue(next);
    setQueue(next);
  }, []);

  const syncQueue = useCallback(async () => {
    const pending = getQueue();
    if (!pending.length || syncing) return;

    setSyncing(true);
    const failed = [];

    for (const item of pending) {
      try {
        await fetch(item.url, {
          method: item.method || 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(item.body),
        });
      } catch {
        failed.push(item);
      }
    }

    saveQueue(failed);
    setQueue(failed);
    setSyncing(false);
  }, [syncing]);

  return { isOnline, queue, enqueue, syncQueue, syncing };
}
