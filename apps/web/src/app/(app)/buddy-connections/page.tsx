'use client';

import { useEffect, useState } from 'react';
import { Shell } from '@/components/layout/Shell';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import {
  getBuddyConnections,
  searchBuddies,
  sendBuddyRequest,
  acceptBuddyRequest,
  declineBuddyRequest,
  type BuddyConnection,
} from '@pulsepass/api-client';
import '@/lib/api';

export default function BuddyConnectionsPage() {
  const [connections, setConnections] = useState<BuddyConnection[]>([]);
  const [search, setSearch] = useState('');
  const [results, setResults] = useState<BuddyConnection['user'][]>([]);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    getBuddyConnections()
      .then(setConnections)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  async function handleSearch() {
    if (!search.trim()) return;
    setSearching(true);
    try {
      setResults(await searchBuddies(search.trim()));
    } catch {
      setResults([]);
    } finally {
      setSearching(false);
    }
  }

  async function handleRequest(userId: string) {
    await sendBuddyRequest(userId);
    setResults((prev) => prev.filter((r) => r.id !== userId));
  }

  async function handleAccept(id: string) {
    await acceptBuddyRequest(id);
    const data = await getBuddyConnections();
    setConnections(data);
  }

  async function handleDecline(id: string) {
    await declineBuddyRequest(id);
    const data = await getBuddyConnections();
    setConnections(data);
  }

  const pending = connections.filter((c) => c.status === 'PENDING');
  const accepted = connections.filter((c) => c.status === 'ACCEPTED');

  return (
    <Shell>
      <PageHeader title="Connexions" />

      <div className="grid gap-8 p-8 lg:grid-cols-2">
        <div className="space-y-6">
          <Card>
            <h3 className="font-kt-display text-lg font-bold text-white">
              Rechercher
            </h3>
            <div className="mt-4 flex gap-3">
              <Input
                label=""
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Nom ou email..."
              />
              <Button onClick={handleSearch} disabled={searching}>
                {searching ? '...' : 'Chercher'}
              </Button>
            </div>
            {results.length > 0 && (
              <div className="mt-4 space-y-2">
                {results.map((r) => (
                  <div key={r.id} className="flex items-center justify-between rounded-xl border border-kt-border bg-kt-surface p-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-kt-primary/20">
                        <span className="font-kt-mono text-xs font-bold text-kt-primary">
                          {r.firstName?.[0] ?? '?'}
                        </span>
                      </div>
                      <p className="font-kt-body text-sm text-kt-on-surface">
                        {r.firstName ?? ''} {r.lastName ?? ''}
                      </p>
                    </div>
                    <Button variant="secondary" onClick={() => handleRequest(r.id)}>
                      Ajouter
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {pending.length > 0 && (
            <Card>
              <h3 className="font-kt-display text-lg font-bold text-white">
                En attente ({pending.length})
              </h3>
              <div className="mt-4 space-y-2">
                {pending.map((c) => (
                  <div key={c.id} className="flex items-center justify-between rounded-xl border border-kt-border bg-kt-surface p-3">
                    <p className="font-kt-body text-sm text-kt-on-surface">
                      {c.user.firstName ?? ''} {c.user.lastName ?? ''}
                    </p>
                    <div className="flex gap-2">
                      <Button variant="primary" onClick={() => handleAccept(c.id)}>
                        Accepter
                      </Button>
                      <Button variant="ghost" onClick={() => handleDecline(c.id)}>
                        Refuser
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>

        <div>
          <h3 className="mb-4 font-kt-display text-lg font-bold text-white">
            Mes connexions ({accepted.length})
          </h3>
          {loading ? (
            <Card><p className="font-kt-mono text-xs text-kt-on-surface-variant">Chargement...</p></Card>
          ) : accepted.length === 0 ? (
            <Card><p className="font-kt-mono text-xs text-kt-on-surface-variant">Aucune connexion.</p></Card>
          ) : (
            <div className="space-y-3">
              {accepted.map((c) => (
                <Card key={c.id} padding="sm">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-kt-primary/20">
                      <span className="font-kt-mono text-sm font-bold text-kt-primary">
                        {c.user.firstName?.[0] ?? '?'}
                      </span>
                    </div>
                    <div>
                      <p className="font-kt-body text-sm font-semibold text-white">
                        {c.user.firstName ?? ''} {c.user.lastName ?? ''}
                      </p>
                      <p className="font-kt-mono text-xs text-kt-on-surface-variant">{c.user.email}</p>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </Shell>
  );
}
