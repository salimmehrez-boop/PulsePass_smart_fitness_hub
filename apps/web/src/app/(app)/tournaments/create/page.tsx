'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Shell } from '@/components/layout/Shell';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { createTournament } from '@pulsepass/api-client';
import '@/lib/api';

const SPORTS = [
  { v: 'PADEL', l: 'Padel' }, { v: 'TENNIS', l: 'Tennis' }, { v: 'BADMINTON', l: 'Badminton' },
  { v: 'SQUASH', l: 'Squash' }, { v: 'TABLE_TENNIS', l: 'Ping-pong' },
  { v: 'FOOTBALL', l: 'Football' }, { v: 'BASKETBALL', l: 'Basket' }, { v: 'VOLLEYBALL', l: 'Volley' },
];

const FORMATS = [
  { v: 'ROUND_ROBIN', l: 'Round Robin' }, { v: 'SINGLE_ELIMINATION', l: 'Elimination directe' }, { v: 'GROUPS_THEN_FINAL', l: 'Groupes + finale' },
];

export default function CreateTournamentPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: '', description: '', sport: 'PADEL', format: 'SINGLE_ELIMINATION',
    maxParticipants: '16', registrationDeadline: '', startAt: '', endAt: '', price: '0',
    address: '', latitude: '', longitude: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const t = await createTournament({
        name: form.name,
        description: form.description || undefined,
        sport: form.sport,
        format: form.format,
        maxParticipants: parseInt(form.maxParticipants),
        registrationDeadline: new Date(form.registrationDeadline).toISOString(),
        startAt: new Date(form.startAt).toISOString(),
        endAt: new Date(form.endAt).toISOString(),
        price: parseInt(form.price),
        address: form.address || undefined,
        latitude: form.latitude ? parseFloat(form.latitude) : undefined,
        longitude: form.longitude ? parseFloat(form.longitude) : undefined,
      });
      router.push(`/tournaments/${t.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Shell>
      <PageHeader title="Creer un tournoi" />
      <div className="max-w-2xl p-8">
        <Card>
          {error && <div className="mb-4 rounded-xl border border-kt-error/30 bg-kt-error/10 px-4 py-3"><p className="font-kt-mono text-xs text-kt-error">{error}</p></div>}
          <form onSubmit={handleSubmit} className="space-y-5">
            <Input label="Nom" value={form.name} onChange={e => setForm({...form, name: e.target.value})} required placeholder="Tournoi de Padel - Printemps 2026" />
            <Input label="Description" value={form.description} onChange={e => setForm({...form, description: e.target.value})} placeholder="Decris ton tournoi..." />
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block font-kt-mono text-xs font-semibold uppercase text-kt-on-surface-variant mb-2">Sport</label>
                <select value={form.sport} onChange={e => setForm({...form, sport: e.target.value})}
                  className="w-full rounded-xl border border-kt-border-bright bg-kt-surface px-4 py-3 text-sm text-kt-on-surface">
                  {SPORTS.map(s => <option key={s.v} value={s.v}>{s.l}</option>)}
                </select>
              </div>
              <div>
                <label className="block font-kt-mono text-xs font-semibold uppercase text-kt-on-surface-variant mb-2">Format</label>
                <select value={form.format} onChange={e => setForm({...form, format: e.target.value})}
                  className="w-full rounded-xl border border-kt-border-bright bg-kt-surface px-4 py-3 text-sm text-kt-on-surface">
                  {FORMATS.map(f => <option key={f.v} value={f.v}>{f.l}</option>)}
                </select>
              </div>
            </div>
            <Input label="Participants max" type="number" value={form.maxParticipants} onChange={e => setForm({...form, maxParticipants: e.target.value})} />
            <Input label="Fin des inscriptions" type="datetime-local" value={form.registrationDeadline} onChange={e => setForm({...form, registrationDeadline: e.target.value})} required />
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Debut" type="datetime-local" value={form.startAt} onChange={e => setForm({...form, startAt: e.target.value})} required />
              <Input label="Fin" type="datetime-local" value={form.endAt} onChange={e => setForm({...form, endAt: e.target.value})} required />
            </div>
            <Input label="Prix (€)" type="number" value={form.price} onChange={e => setForm({...form, price: e.target.value})} />
            <Input label="Adresse" value={form.address} onChange={e => setForm({...form, address: e.target.value})} />
            <Button type="submit" disabled={loading} className="w-full">{loading ? 'Creation...' : 'Creer le tournoi'}</Button>
          </form>
        </Card>
      </div>
    </Shell>
  );
}
