'use client';

import { ShellPartner } from '@/components/layout/ShellPartner';
import '@/lib/api';

export default function PartnerLayout({ children }: { children: React.ReactNode }) {
  return <ShellPartner>{children}</ShellPartner>;
}
