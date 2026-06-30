'use client';

import { useEffect, useState } from 'react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageSkeleton } from '@/components/ui/PageSkeleton';
import {
  getPartnerSlots, createPartnerSlot, cancelPartnerSlot,
  getPartnerFacilities, type PartnerSlot, type PartnerFacility,
} from '@pulsepass/api-client';
import { CalendarDays, Plus, X, Coins, Users, Clock } from 'lucide-react';

const ACTIVITIES = [
  { v: 'YOGA', l: 'Yoga' }, { v: 'PADEL', l: 'Padel' }, { v: 'SWIMMING', l: 'Natation' },
  { v: 'CROSSFIT', l: 'CrossFit' }, { v: 'RUNNING', l: 'Running' }, { v: 'PILATES', l: 'Pilates' },
  { v: 'MUSCULATION', l: 'Musculation' }, { v: 'BOXING', l: 'Boxe' }, { v: 'DANCE', l: 'Danse' },
];

function slotStatusStyle(status: string) {
  if (status === 'OPEN') return { dot: 'bg-kt-success', badge: 'bg-kt-success/15 text-kt-success', label: 'Ouvert' };
  if (status === 'FULL') return { dot: 'bg-kt-warning', badge: 'bg-kt-warning/15 text-kt-warning', label: 'Complet' };
  return { dot: 'bg-kt-error', badge: 'bg-kt-error/15 text-kt-error', label: 'Annule' };
}

const SELECT_CLS = 'w-full rounded-xl border border-kt-border-bright bg-kt-surface-low px-4 py-3 font-kt-body text-sm text-kt-on-surface transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-kt-primary/40 focus:border-kt-primary hover:border-kt-border-bright/80';
const LABEL_CLS = 'block font-kt-mono text-xs font-semibold uppercase tracking-wider text-kt-on-surface-variant mb-1.5';

export default function PartnerSlotsPage() {
  const [slots, setSlots] = useState<PartnerSlot[]>([]);
  const [facilities, setFacilities] = useState<PartnerFacility[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ facilityId: '', activityType: 'MUSCULATION', startAt: '', endAt: '', capacity: '10', creditCost: '3' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function loadSlots() {
    setSlots(await getPartnerSlots().catch(() => []));
  }

  useEffect(() => {
    Promise.all([getPartnerSlots().catch(() => []), getPartnerFacilities().catch(() => [])]).then(([s, f]) => {
      setSlots(s);
      setFacilities(f);
      if (f.length > 0) setForm((p) => ({ ...p, facilityId: f[0].id }));
    }).finally(() => setLoading(false));
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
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
      await loadSlots();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la creation');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCancel(slotId: string) {
    await cancelPartnerSlot(slotId).catch(() => {});
    await loadSlots();
  }

  if (loading) return <><PageHeader title="Creneaux" /><PageSkeleton cards={0} rows={4} /></>;

  return (
    <>
      <PageHeader
        title="Creneaux"
        subtitle={`${slots.length} creneau${slots.length > 1 ? 'x' : ''}`}
        action={
          <Button
            size="sm"
            variant={showForm ? 'secondary' : 'primary'}
            leftIcon={showForm ? <X size={14} /> : <Plus size={14} />}
            onClick={() => setShowForm(!showForm)}
          >
            {showForm ? 'Annuler' : 'Nouveau creneau'}
          </Button>
        }
      />

      <div className="space-y-6 p-8">
        {/* Create form */}
        {showForm && (
          <Card glow>
            <h3 className="mb-5 font-kt-display text-lg font-bold text-white">Nouveau creneau</h3>
            {error && (
              <div role="alert" className="mb-5 rounded-xl border border-kt-error/30 bg-kt-error/10 px-4 py-3">
                <p className="font-kt-mono text-xs text-kt-error">{error}</p>
              </div>
            )}
            <form onSubmit={handleCreate} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className={LABEL_CLS}>Salle</label>
                <select value={form.facilityId} onChange={(e) => setForm({ ...form, facilityId: e.target.value })} className={SELECT_CLS}>
                  {facilities.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
                </select>
              </div>
              <div>
                <label className={LABEL_CLS}>Activite</label>
                <select value={form.activityType} onChange={(e) => setForm({ ...form, activityType: e.target.value })} className={SELECT_CLS}>
                  {ACTIVITIES.map((a) => <option key={a.v} value={a.v}>{a.l}</option>)}
                </select>
              </div>
              <Input label="Capacite" type="number" min="1" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} leftIcon={<Users size={14} />} />
              <Input label="Cout (credits)" type="number" min="1" value={form.creditCost} onChange={(e) => setForm({ ...form, creditCost: e.target.value })} leftIcon={<Coins size={14} />} />
              <Input label="Debut" type="datetime-local" value={form.startAt} onChange={(e) => setForm({ ...form, startAt: e.target.value })} />
              <Input label="Fin" type="datetime-local" value={form.endAt} onChange={(e) => setForm({ ...form, endAt: e.target.value })} />
              <div className="flex items-end sm:col-span-2 lg:col-span-3">
                <Button type="submit" disabled={submitting} className="w-full sm:w-auto" leftIcon={<Plus size={14} />}>
                  {submitting ? 'Creation...' : 'Creer le creneau'}
                </Button>
              </div>
            </form>
          </Card>
        )}

        {/* Slots list */}
        {slots.length === 0 ? (
          <EmptyState
            icon={CalendarDays}
            title="Aucun creneau"
            description="Creez votre premier creneau pour commencer a accueillir des membres."
            action={<Button size="sm" leftIcon={<Plus size={14} />} onClick={() => setShowForm(true)}>Creer un creneau</Button>}
          />
        ) : (
          <div className="space-y-3">
            {slots.map((s) => {
              const st = slotStatusStyle(s.status);
              const fillPct = s.capacity > 0 ? Math.round((s.currentBookings / s.capacity) * 100) : 0;
              return (
                <div key={s.id} className="group flex items-center gap-4 rounded-2xl border border-kt-border bg-kt-surface-mid px-5 py-4 transition-all duration-200 hover:border-kt-primary/20 hover:bg-kt-surface-high">
                  {/* Status dot */}
                  <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${st.dot} shadow-[0_0_6px_currentColor]`} aria-hidden="true" />

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-kt-display text-sm font-bold text-white">{s.facilityName}</p>
                      <span className={`rounded-full px-2.5 py-0.5 font-kt-mono text-[10px] font-bold uppercase tracking-wider ${st.badge}`}>
                        {st.label}
                      </span>
                      <span className="rounded-full bg-kt-primary/15 px-2.5 py-0.5 font-kt-mono text-[10px] font-bold uppercase tracking-wider text-kt-primary">
                        {s.activityType}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center gap-4 flex-wrap">
                      <div className="flex items-center gap-1.5 text-kt-on-surface-variant">
                        <Clock size={11} aria-hidden="true" />
                        <span className="font-kt-mono text-xs">
                          {new Date(s.startAt).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                          {' → '}
                          {new Date(s.endAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-kt-on-surface-variant">
                        <Users size={11} aria-hidden="true" />
                        <span className="font-kt-mono text-xs tabular-nums">{s.currentBookings}/{s.capacity}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-kt-primary">
                        <Coins size={11} aria-hidden="true" />
                        <span className="font-kt-mono text-xs font-bold tabular-nums">{s.creditCost} CR</span>
                      </div>
                    </div>
                    {/* Capacity bar */}
                    <div className="mt-2 h-1 w-full max-w-[160px] rounded-full bg-kt-surface-highest overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${fillPct >= 100 ? 'bg-kt-warning' : 'bg-kt-primary'}`}
                        style={{ width: `${Math.min(100, fillPct)}%` }}
                        role="progressbar"
                        aria-valuenow={fillPct}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-label={`${fillPct}% complet`}
                      />
                    </div>
                  </div>

                  {/* Cancel */}
                  {s.status === 'OPEN' && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleCancel(s.id)}
                      className="opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                      aria-label={`Annuler le creneau ${s.facilityName}`}
                    >
                      Annuler
                    </Button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
