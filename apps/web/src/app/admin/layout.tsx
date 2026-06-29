'use client';

import { ShellPartner } from '@/components/layout/ShellPartner';
import '@/lib/api';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <ShellPartner>{children}</ShellPartner>;
}
