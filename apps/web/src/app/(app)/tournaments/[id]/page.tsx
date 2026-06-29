'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Shell } from '@/components/layout/Shell';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import {
  getTournament, joinTournament, withdrawTournament, recordMatchScore, getBracket,
  type TournamentDetail, type TournamentMatch,
} from '@pulsepass/api-client';
import '@/lib/api';

const SPORT_LABELS: Record<string, string> = {
  PADEL: 'Padel', TENNIS: 'Tennis', BADMINTON: 'Badminton', SQUASH: 'Squash',
  TABLE_TENNIS: 'Ping-pong', FOOTBALL: 'Football', BASKETBALL: 'Basket', VOLLEYBALL: 'Volley',
};

export default function TournamentDetailPage() {
  const params = useParams();
  const id = params.id as string;

  const [tournament, setTournament] = useState<TournamentDetail | null>(null);
  const [bracket, setBracket] = useState<TournamentMatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'details' | 'bracket'>('details');
  const [scoreForm, setScoreForm] = useState<{ matchId: string; home: string; away: string } | null>(null);

  useEffect(() => {
    async function fetch() {
      try {
        setTournament(await getTournament(id));
        setBracket(await getBracket(id).catch(() => []));
      } finally {
        setLoading(false);
      }
    }
    fetch();
  }, [id]);

  async function handleJoin() {
    try { await joinTournament(id); setTournament(await getTournament(id)); } catch {}
  }

  async function handleWithdraw() {
    try { await withdrawTournament(id); setTournament(await getTournament(id)); } catch {}
  }

  async function handleScore(matchId: string) {
    if (!scoreForm) return;
    try {
      await recordMatchScore(id, matchId, parseInt(scoreForm.home), parseInt(scoreForm.away));
      setScoreForm(null);
      setTournament(await getTournament(id));
    } catch {}
  }

  if (loading) return <Shell><PageHeader title="Chargement..." /><div className="p-8"><Card><p className="font-kt-mono text-sm text-kt-on-surface-variant">Chargement...</p></Card></div></Shell>;
  if (!tournament) return <Shell><PageHeader title="Introuvable" /><div className="p-8"><Card><p className="font-kt-mono text-sm text-kt-on-surface-variant">Tournoi introuvable.</p></Card></div></Shell>;

  return (
    <Shell>
      <PageHeader title={tournament.name} subtitle={SPORT_LABELS[tournament.sport] ?? tournament.sport} />
      <div className="border-b border-kt-border px-8 flex gap-1">
        {(['details', 'bracket'] as const).map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-5 py-3 font-kt-mono text-xs font-semibold uppercase tracking-wider border-b-2 transition-colors ${tab === t ? 'border-kt-primary text-kt-primary' : 'border-transparent text-kt-on-surface-variant hover:text-kt-on-surface'}`}>
            {t === 'bracket' ? `Tableau (${bracket.length})` : 'Details'}
          </button>
        ))}
      </div>

      <div className="p-8">
        {tab === 'details' && (
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2 space-y-6">
              <Card>
                <h3 className="font-kt-display text-lg font-bold text-white">Format</h3>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div><p className="font-kt-mono text-xs text-kt-on-surface-variant">Format</p><Badge variant="info">{tournament.format}</Badge></div>
                  <div><p className="font-kt-mono text-xs text-kt-on-surface-variant">Participants</p><p className="font-kt-display text-lg font-bold text-white">{tournament.currentParticipants}/{tournament.maxParticipants}</p></div>
                  <div><p className="font-kt-mono text-xs text-kt-on-surface-variant">Debut</p><p className="font-kt-body text-sm text-kt-on-surface">{new Date(tournament.startAt).toLocaleDateString('fr-FR')}</p></div>
                  <div><p className="font-kt-mono text-xs text-kt-on-surface-variant">Fin inscriptions</p><p className="font-kt-body text-sm text-kt-on-surface">{new Date(tournament.registrationDeadline).toLocaleDateString('fr-FR')}</p></div>
                </div>
              </Card>
              {tournament.description && (
                <Card><h3 className="font-kt-display text-lg font-bold text-white">Description</h3><p className="mt-3 font-kt-body text-sm text-kt-on-surface-variant leading-relaxed">{tournament.description}</p></Card>
              )}
            </div>
            <div>
              <Card>
                <p className="font-kt-mono text-xs text-kt-on-surface-variant uppercase">Status</p>
                <div className="mt-2"><Badge variant={tournament.status === 'OPEN' ? 'success' : tournament.status === 'ONGOING' ? 'info' : 'default'}>{tournament.status}</Badge></div>
                {tournament.price > 0 && <p className="mt-3 font-kt-display text-xl font-bold text-kt-primary">{tournament.price}€</p>}
                <div className="mt-4">
                  {tournament.joined ? (
                    <div>
                      <Badge variant="success">Inscrit</Badge>
                      <Button variant="ghost" className="mt-4 w-full" onClick={handleWithdraw}>Se desinscrire</Button>
                    </div>
                  ) : tournament.status === 'OPEN' ? (
                    <Button className="w-full" onClick={handleJoin}>Rejoindre</Button>
                  ) : null}
                </div>
              </Card>
            </div>
          </div>
        )}

        {tab === 'bracket' && (
          <div className="max-w-2xl space-y-4">
            {bracket.length === 0 ? <Card><p className="font-kt-mono text-sm text-kt-on-surface-variant">Le tableau nest pas encore disponible.</p></Card>
            : bracket.map((m) => (
              <Card key={m.id} padding="sm">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <p className="font-kt-mono text-xs text-kt-on-surface-variant">Tour {m.round}</p>
                    <div className="mt-2 flex items-center gap-3">
                      <span className="font-kt-body text-sm font-semibold text-white flex-1">{m.homeParticipant?.name ?? 'TBD'}</span>
                      <span className="font-kt-display text-lg font-bold text-kt-primary">{m.homeScore ?? '-'}</span>
                      <span className="font-kt-mono text-xs text-kt-on-surface-variant">vs</span>
                      <span className="font-kt-display text-lg font-bold text-kt-tertiary">{m.awayScore ?? '-'}</span>
                      <span className="font-kt-body text-sm font-semibold text-white flex-1 text-right">{m.awayParticipant?.name ?? 'TBD'}</span>
                    </div>
                  </div>
                  {m.status === 'SCHEDULED' || m.status === 'IN_PROGRESS' ? (
                    scoreForm?.matchId === m.id ? (
                      <div className="ml-4 flex items-center gap-2">
                        <input type="number" value={scoreForm.home} onChange={e => setScoreForm({ ...scoreForm, home: e.target.value })}
                          className="w-16 rounded-lg border border-kt-border-bright bg-kt-surface px-2 py-1 text-center font-kt-mono text-xs text-kt-on-surface" />
                        <span className="font-kt-mono text-xs">-</span>
                        <input type="number" value={scoreForm.away} onChange={e => setScoreForm({ ...scoreForm, away: e.target.value })}
                          className="w-16 rounded-lg border border-kt-border-bright bg-kt-surface px-2 py-1 text-center font-kt-mono text-xs text-kt-on-surface" />
                        <Button variant="primary" onClick={() => handleScore(m.id)}>OK</Button>
                      </div>
                    ) : (
                      <Button variant="secondary" onClick={() => setScoreForm({ matchId: m.id, home: '', away: '' })}>Score</Button>
                    )
                  ) : <Badge variant={m.status === 'COMPLETED' ? 'success' : 'default'}>{m.status}</Badge>}
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </Shell>
  );
}
