'use client';

import { useEffect, useState } from 'react';
import { Shell } from '@/components/layout/Shell';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageSkeleton } from '@/components/ui/PageSkeleton';
import {
  getBuddyConnections,
  searchBuddies,
  sendBuddyRequest,
  acceptBuddyRequest,
  declineBuddyRequest,
  type BuddyConnection,
} from '@pulsepass/api-client';
import '@/lib/api';
import { Users, UserPlus, Check, X, Search, UserCheck } from 'lucide-react';

function Avatar({ name, size = 'md' }: { name: string; size?: 'sm' | 'md' }) {
  const initial = name.charAt(0).toUpperCase();
  const cls = size === 'sm'
    ? 'h-8 w-8 text-xs'
    : 'h-10 w-10 text-sm';
  return (
    <div className={`flex shrink-0 items-center justify-center rounded-full bg-kt-primary/20 font-kt-mono font-bold text-kt-primary ${cls}`}>
      {initial}
    </div>
  );
}

export default function BuddyConnectionsPage() {
  const [connections, setConnections] = useState<BuddyConnection[]>([]);
  const [search, setSearch] = useState('');
  const [results, setResults] = useState<BuddyConnection['user'][]>([]);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [actionId, setActionId] = useState<string | null>(null);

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
    } catch { setResults([]); }
    finally { setSearching(false); }
  }

  async function handleRequest(userId: string) {
    setActionId(userId);
    try {
      await sendBuddyRequest(userId);
      setResults((prev) => prev.filter((r) => r.id !== userId));
    } catch { /* ignore */ }
    finally { setActionId(null); }
  }

  async function handleAccept(id: string) {
    setActionId(id);
    try {
      await acceptBuddyRequest(id);
      setConnections(await getBuddyConnections());
    } catch { /* ignore */ }
    finally { setActionId(null); }
  }

  async function handleDecline(id: string) {
    setActionId(id);
    try {
      await declineBuddyRequest(id);
      setConnections(await getBuddyConnections());
    } catch { /* ignore */ }
    finally { setActionId(null); }
  }

  const pending = connections.filter((c) => c.status === 'PENDING');
  const accepted = connections.filter((c) => c.status === 'ACCEPTED');

  return (
    <Shell>
      <PageHeader
        title="Connexions"
        subtitle={`${accepted.length} ami${accepted.length > 1 ? 's' : ''} · ${pending.length} en attente`}
      />

      <div className="grid gap-8 p-8 lg:grid-cols-2">
        {/* Left column: search + pending */}
        <div className="space-y-6">
          {/* Search */}
          <Card>
            <h3 className="mb-4 flex items-center gap-2 font-kt-display text-base font-bold text-white">
              <Search size={15} className="text-kt-primary" aria-hidden="true" />
              Trouver un buddy
            </h3>
            <div className="flex gap-2">
              <Input
                label=""
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                placeholder="Nom ou email..."
                className="flex-1"
              />
              <Button
                onClick={handleSearch}
                disabled={searching || !search.trim()}
                size="sm"
              >
                {searching ? '...' : 'Chercher'}
              </Button>
            </div>

            {results.length > 0 && (
              <div className="mt-4 space-y-2">
                {results.map((r) => (
                  <div
                    key={r.id}
                    className="flex items-center justify-between rounded-xl border border-kt-border bg-kt-surface p-3 transition-colors hover:border-kt-primary/20"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar name={r.firstName ?? r.email} size="sm" />
                      <div className="min-w-0">
                        <p className="font-kt-body text-sm font-semibold text-white truncate">
                          {r.firstName ?? ''} {r.lastName ?? ''}
                        </p>
                        <p className="font-kt-mono text-xs text-kt-on-surface-variant truncate">{r.email}</p>
                      </div>
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      leftIcon={<UserPlus size={13} />}
                      onClick={() => handleRequest(r.id)}
                      disabled={actionId === r.id}
                    >
                      Ajouter
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Pending requests */}
          {pending.length > 0 && (
            <Card>
              <h3 className="mb-4 flex items-center gap-2 font-kt-display text-base font-bold text-white">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-kt-warning/20 font-kt-mono text-[10px] font-bold text-kt-warning">
                  {pending.length}
                </span>
                Demandes en attente
              </h3>
              <div className="space-y-2">
                {pending.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between rounded-xl border border-kt-border bg-kt-surface p-3 transition-colors hover:border-kt-warning/20"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar name={c.user.firstName ?? c.user.email} size="sm" />
                      <div className="min-w-0">
                        <p className="font-kt-body text-sm font-semibold text-white truncate">
                          {c.user.firstName ?? ''} {c.user.lastName ?? ''}
                        </p>
                        <p className="font-kt-mono text-xs text-kt-on-surface-variant truncate">{c.user.email}</p>
                      </div>
                    </div>
                    <div className="flex gap-1.5 shrink-0">
                      <Button
                        size="sm"
                        leftIcon={<Check size={12} />}
                        onClick={() => handleAccept(c.id)}
                        disabled={actionId === c.id}
                      >
                        Accepter
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        leftIcon={<X size={12} />}
                        onClick={() => handleDecline(c.id)}
                        disabled={actionId === c.id}
                      >
                        Refuser
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>

        {/* Right column: connections */}
        <div>
          <h3 className="mb-4 flex items-center gap-2 font-kt-display text-base font-bold text-white">
            <UserCheck size={16} className="text-kt-success" aria-hidden="true" />
            Mes connexions
            <span className="rounded-full bg-kt-success/15 px-2 py-0.5 font-kt-mono text-[10px] font-bold text-kt-success">
              {accepted.length}
            </span>
          </h3>

          {loading ? (
            <PageSkeleton cards={0} rows={4} />
          ) : accepted.length === 0 ? (
            <EmptyState
              icon={Users}
              title="Aucune connexion"
              description="Recherchez d'autres membres et envoyez-leur une demande de connexion."
            />
          ) : (
            <div className="space-y-3">
              {accepted.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center gap-3 rounded-2xl border border-kt-border bg-kt-surface-mid p-4 transition-all duration-200 hover:border-kt-primary/20 hover:bg-kt-surface-high"
                >
                  <Avatar name={c.user.firstName ?? c.user.email} />
                  <div className="flex-1 min-w-0">
                    <p className="font-kt-body text-sm font-semibold text-white truncate">
                      {c.user.firstName ?? ''} {c.user.lastName ?? ''}
                    </p>
                    <p className="font-kt-mono text-xs text-kt-on-surface-variant truncate">{c.user.email}</p>
                  </div>
                  <span className="flex h-2 w-2 shrink-0 rounded-full bg-kt-success" aria-label="Connecté" />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Shell>
  );
}
