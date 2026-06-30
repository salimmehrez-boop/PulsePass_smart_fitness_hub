'use client';

import { useEffect, useState } from 'react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageSkeleton } from '@/components/ui/PageSkeleton';
import { Badge } from '@/components/ui/Badge';
import { getProfile, type UserProfile } from '@pulsepass/api-client';
import { Users, ShieldCheck, Shield, User } from 'lucide-react';

const ROLE_META: Record<string, { icon: React.ElementType; badge: 'warning' | 'info' | 'default'; label: string }> = {
  ADMIN:   { icon: ShieldCheck, badge: 'warning', label: 'Admin' },
  PARTNER: { icon: Shield, badge: 'info', label: 'Partenaire' },
  USER:    { icon: User, badge: 'default', label: 'Utilisateur' },
};

export default function AdminUsersPage() {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getProfile().then((u) => setUsers([u])).catch(() => {}).finally(() => setLoading(false));
  }, []);

  if (loading) return <><PageHeader title="Utilisateurs" subtitle="Administration" /><PageSkeleton cards={0} rows={5} /></>;

  return (
    <>
      <PageHeader
        title="Utilisateurs"
        subtitle={`${users.length} compte${users.length > 1 ? 's' : ''} enregistre${users.length > 1 ? 's' : ''}`}
      />

      <div className="p-8">
        {users.length === 0 ? (
          <EmptyState icon={Users} title="Aucun utilisateur" description="Aucun compte utilisateur n'a ete trouve." />
        ) : (
          <div className="overflow-hidden rounded-2xl border border-kt-border">
            {/* Header */}
            <div className="grid grid-cols-[2fr_1fr_1fr_auto] gap-4 border-b border-kt-border bg-kt-surface px-6 py-3">
              {['Utilisateur', 'Role', 'Statut', 'Actions'].map((h) => (
                <p key={h} className="font-kt-mono text-[10px] font-bold uppercase tracking-widest text-kt-on-surface-variant last:text-right">{h}</p>
              ))}
            </div>

            <div className="divide-y divide-kt-border bg-kt-surface-mid">
              {users.map((u) => {
                const role = u.role ?? 'USER';
                const meta = ROLE_META[role] ?? ROLE_META.USER;
                const RoleIcon = meta.icon;
                const initials = ((u.firstName?.[0] ?? '') + (u.lastName?.[0] ?? '')).toUpperCase() || u.email[0].toUpperCase();
                const fullName = [u.firstName, u.lastName].filter(Boolean).join(' ');
                return (
                  <div key={u.id} className="grid grid-cols-[2fr_1fr_1fr_auto] items-center gap-4 px-6 py-4 transition-colors hover:bg-kt-surface-high">
                    {/* User */}
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-kt-primary/20 font-kt-mono text-sm font-bold text-kt-primary">
                        {initials}
                      </div>
                      <div className="min-w-0">
                        <p className="font-kt-body text-sm font-semibold text-white truncate">{fullName || '—'}</p>
                        <p className="font-kt-mono text-xs text-kt-on-surface-variant truncate">{u.email}</p>
                      </div>
                    </div>

                    {/* Role */}
                    <div className="flex items-center gap-1.5">
                      <RoleIcon size={12} className="text-kt-on-surface-variant shrink-0" aria-hidden="true" />
                      <Badge variant={meta.badge}>{meta.label}</Badge>
                    </div>

                    {/* Status */}
                    <div className="flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-kt-success" aria-hidden="true" />
                      <span className="font-kt-mono text-xs text-kt-on-surface-variant">Actif</span>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center justify-end gap-2">
                      <Button variant="ghost" size="sm">Bloquer</Button>
                      <Button variant="danger" size="sm">Supprimer</Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
