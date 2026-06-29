'use client';

import { useEffect, useState } from 'react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { getProfile, type UserProfile } from '@pulsepass/api-client';

export default function AdminUsersPage() {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetch() {
      try {
        setUsers([await getProfile()]);
      } finally {
        setLoading(false);
      }
    }
    fetch();
  }, []);

  if (loading) {
    return <><PageHeader title="Utilisateurs" subtitle="Chargement..." /><div className="p-8"><Card><p className="font-kt-mono text-sm text-kt-on-surface-variant">Chargement...</p></Card></div></>;
  }

  return (
    <>
      <PageHeader title="Utilisateurs" subtitle="Administration" />
      <div className="p-8">
        <div className="space-y-3">
          {users.map((u) => (
            <Card key={u.id} padding="sm">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-kt-primary/20">
                    <span className="font-kt-mono text-sm font-bold text-kt-primary">{u.firstName?.[0] ?? u.email[0]}</span>
                  </div>
                  <div>
                    <p className="font-kt-body text-sm font-semibold text-white">{u.firstName ?? ''} {u.lastName ?? ''}</p>
                    <p className="font-kt-mono text-xs text-kt-on-surface-variant">{u.email}</p>
                    <Badge variant={u.role === 'ADMIN' ? 'warning' : u.role === 'PARTNER' ? 'info' : 'default'}>{u.role}</Badge>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button variant="ghost">Bloquer</Button>
                  <Button variant="ghost">Supprimer</Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </>
  );
}
