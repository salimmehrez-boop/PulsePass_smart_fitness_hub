'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { logout } from '@/lib/auth';
import '@/lib/api';

export default function LogoutPage() {
  const router = useRouter();

  useEffect(() => {
    logout().finally(() => router.replace('/login'));
  }, [router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-kt-bg">
      <p className="font-kt-mono text-sm text-kt-on-surface-variant">Déconnexion...</p>
    </div>
  );
}
