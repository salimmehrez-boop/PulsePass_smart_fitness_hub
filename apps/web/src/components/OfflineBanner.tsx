'use client';

import { useEffect, useState } from 'react';

export function useNetworkStatus() {
  const [online, setOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);

  useEffect(() => {
    function handleOnline() { setOnline(true); }
    function handleOffline() { setOnline(false); }
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return online;
}

export function OfflineBanner() {
  const online = useNetworkStatus();

  if (online) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 bg-kt-warning/90 px-4 py-2 text-center backdrop-blur">
      <p className="font-kt-mono text-xs font-semibold uppercase tracking-wider text-kt-on-primary">
        Mode hors-ligne — Les donnees seront synchronisees a la reconnexion
      </p>
    </div>
  );
}
