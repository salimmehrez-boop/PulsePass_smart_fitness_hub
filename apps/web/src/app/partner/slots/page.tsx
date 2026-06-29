'use client';

import { useEffect, useState } from 'react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { getPartnerSlots, createPartnerSlot, cancelPartnerSlot, getPartnerFacilities, type PartnerSlot, type PartnerFacility } from '@pulsepass/api-client';

const ACTIVITIES = [{ v: 'YOGA', l: 'Yoga' }, { v: 'PADEL', l: 'Padel' }, { v: 'SWIMMING', l: 'Natation' }, { v: 'CROSSFIT', l: 'CrossFit' }, { v: 'RUNNING', l: 'Running' }, { v: 'PILATES', l: 'Pilates' }, { v: 'MUSCULATION', l: 'Musculation' }, { v: 'BOXING', l: 'Boxe' }, { v: 'DANCE', l: 'Danse' }];

export default function PartnerSlotsPage() {
  const [slots, setSlots] = useState<PartnerSlot[]>([]);
  const [facilities, setFacilities] = useState<PartnerFacility[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ facilityId: '', activityType: 'MUSCULATION', startAt: '', endAt: '', capacity: '10', creditCost: '3' });
  const [error, setError] = useState('');

  async function loadSlots() { try { setSlots(await getPartnerSlots()); } catch {} }

  useEffect(() => {
    async function init() {
      try {
        const [s, f] = await Promise.all([getPartnerSlots(), getPartnerFacilities()]);
        setSlots(s);
        setFacilities(f);
        if (f.length > 0) setForm((p) => ({ ...p, facilityId: f[0].id }));
      } finally {
        setLoading(false);
      }
    }
    init();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      await createPartnerSlot({
        facilityId: form.facilityId,
        activityType: form.activityType as PartnerSlot['activityType'],
        startAt: new Date(form.startAt).toISOString(),
        endAt: new Date(form.endAt).toISOString(),
        capacity: parseInt(form.capacity),
        creditCost: parseInt(form.creditCost),
      });
      setShowForm(false);
      loadSlots();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur');
    }
  }

  async function handleCancel(slotId: string) {
    await cancelPartnerSlot(slotId);
    loadSlots();
  }

  return (
    <>
      <PageHeader title="Creneaux" subtitle={`${slots.length} creneau${slots.length > 1 ? 'x' : ''}`}
        action={<Button onClick={() => setShowForm(!showForm)}>{showForm ? 'Fermer' : 'Nouveau creneau'}</Button>} />
      <div className="space-y-6 p-8">
        {showForm && (
          <Card>
            <h3 className="font-kt-display text-lg font-bold text-white mb-4">Nouveau creneau</h3>
            {error && <div className="mb-4 rounded-xl border border-kt-error/30 bg-kt-error/10 px-4 py-3"><p className="font-kt-mono text-xs text-kt-error">{error}</p></div>}
            <form onSubmit={handleCreate} className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="block font-kt-mono text-xs font-semibold uppercase text-kt-on-surface-variant mb-2">Salle</label>
                <select value={form.facilityId} onChange={(e) => setForm({ ...form, facilityId: e.target.value })}
                  className="w-full rounded-xl border border-kt-border-bright bg-kt-surface px-4 py-3 text-sm text-kt-on-surface">
                  <option value="">--</option>
                  {facilities.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block font-kt-mono text-xs font-semibold uppercase text-kt-on-surface-variant mb-2">Activite</label>
                <select value={form.activityType} onChange={(e) => setForm({ ...form, activityType: e.target.value })}
                  className="w-full rounded-xl border border-kt-border-bright bg-kt-surface px-4 py-3 text-sm text-kt-on-surface">
                  {ACTIVITIES.map((a) => <option key={a.v} value={a.v}>{a.l}</option>)}
                </select>
              </div>
              <Input label="Capacite" type="number" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} />
              <Input label="Cout (credits)" type="number" value={form.creditCost} onChange={(e) => setForm({ ...form, creditCost: e.target.value })} />
              <Input label="Debut" type="datetime-local" value={form.startAt} onChange={(e) => setForm({ ...form, startAt: e.target.value })} />
              <Input label="Fin" type="datetime-local" value={form.endAt} onChange={(e) => setForm({ ...form, endAt: e.target.value })} />
              <div className="flex items-end"><Button type="submit" className="w-full">Creer</Button></div>
            </form>
          </Card>
        )}

        {loading ? <Card><p className="font-kt-mono text-sm text-kt-on-surface-variant">Chargement...</p></Card> : slots.length === 0 ? (
          <Card><p className="font-kt-mono text-sm text-kt-on-surface-variant">Aucun creneau.</p></Card>
        ) : (
          <div className="space-y-3">
            {slots.map((s) => (
              <Card key={s.id} padding="sm">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className={`inline-block h-2 w-2 rounded-full ${s.status === 'OPEN' ? 'bg-kt-success' : s.status === 'FULL' ? 'bg-kt-warning' : 'bg-kt-error'}`} />
                      <span className="font-kt-display text-sm font-bold text-white">{s.facilityName}</span>
                    </div>
                    <p className="mt-1 font-kt-mono text-xs text-kt-primary">{s.activityType}</p>
                    <p className="font-kt-body text-sm text-kt-on-surface-variant">
                      {new Date(s.startAt).toLocaleString('fr-FR')} &rarr; {new Date(s.endAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                    </p>
                    <p className="font-kt-mono text-xs text-kt-on-surface-variant">{s.currentBookings}/{s.capacity} &bull; {s.creditCost} CR</p>
                  </div>
                  <Button variant="ghost" onClick={() => handleCancel(s.id)}>Annuler</Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
