'use client';

import { FormEvent, useEffect, useState } from 'react';
import {
  createSettlementBatch,
  getSettlementBatches,
  refreshSettlements,
  updateSettlementBatch,
  type SettlementBatch,
} from '@pulsepass/api-client';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Banknote, RefreshCcw } from 'lucide-react';

const inputClass =
  'rounded-xl border border-kt-border bg-kt-surface px-4 py-3 font-kt-mono text-sm text-white outline-none focus:border-kt-tertiary';

const nextStatus: Record<string, 'APPROVED' | 'PROCESSING' | 'PAID' | undefined> = {
  DRAFT: 'APPROVED',
  APPROVED: 'PROCESSING',
  PROCESSING: 'PAID',
};

export default function SettlementsPage() {
  const [batches, setBatches] = useState<SettlementBatch[]>([]);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function load() {
    setBatches(await getSettlementBatches());
  }

  useEffect(() => {
    load().catch(error => setMessage(error instanceof Error ? error.message : 'Erreur'));
  }, []);

  async function refresh() {
    setBusy(true);
    try {
      const result = await refreshSettlements();
      await load();
      setMessage(`${result.noShowsMarked} no-show(s) identifié(s), ${result.payablesMadeEligible} paiement(s) rendu(s) éligible(s).`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Actualisation impossible');
    } finally {
      setBusy(false);
    }
  }

  async function createBatch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    const form = new FormData(event.currentTarget);
    try {
      await createSettlementBatch(
        new Date(String(form.get('start'))).toISOString(),
        new Date(`${String(form.get('end'))}T23:59:59`).toISOString(),
      );
      await load();
      setMessage('Lot de règlement créé et montants éligibles verrouillés.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Création impossible');
    } finally {
      setBusy(false);
    }
  }

  async function advance(batch: SettlementBatch) {
    const status = nextStatus[batch.status];
    if (!status) return;
    const reference = status === 'PAID' ? window.prompt('Référence bancaire ou CMI') || undefined : undefined;
    if (status === 'PAID' && !reference) return;
    setBusy(true);
    try {
      await updateSettlementBatch(batch.id, status, reference);
      await load();
      setMessage(`Lot passé au statut ${status}.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Mise à jour impossible');
    } finally {
      setBusy(false);
    }
  }

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10);
  const today = now.toISOString().slice(0, 10);

  return (
    <>
      <PageHeader title="Règlements salles" subtitle="Commissions, payables et rapprochement bancaire" />
      <div className="space-y-6 p-8">
        {message && <div className="rounded-xl border border-kt-tertiary/30 bg-kt-tertiary/10 p-4 font-kt-mono text-xs text-kt-tertiary">{message}</div>}

        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <h2 className="font-kt-display text-lg font-bold text-white">Clôturer l’activité</h2>
            <p className="my-3 font-kt-body text-sm text-kt-on-surface-variant">Marque les absences après la fin des séances et libère les montants dus aux salles.</p>
            <Button onClick={refresh} disabled={busy} leftIcon={<RefreshCcw size={15} />}>Actualiser les payables</Button>
          </Card>
          <Card>
            <h2 className="mb-3 font-kt-display text-lg font-bold text-white">Nouveau lot</h2>
            <form onSubmit={createBatch} className="flex flex-wrap items-end gap-3">
              <label className="grid gap-1 font-kt-mono text-[10px] uppercase text-kt-on-surface-variant">Du<input className={inputClass} type="date" name="start" defaultValue={monthStart} required /></label>
              <label className="grid gap-1 font-kt-mono text-[10px] uppercase text-kt-on-surface-variant">Au<input className={inputClass} type="date" name="end" defaultValue={today} required /></label>
              <Button type="submit" disabled={busy} leftIcon={<Banknote size={15} />}>Créer le lot</Button>
            </form>
          </Card>
        </div>

        <div className="space-y-4">
          {batches.map(batch => (
            <Card key={batch.id}>
              <div className="flex flex-wrap items-center justify-between gap-5">
                <div>
                  <div className="flex items-center gap-2"><p className="font-kt-display text-lg font-bold text-white">Lot {batch.id.slice(0, 8)}</p><Badge variant={batch.status === 'PAID' ? 'success' : 'info'}>{batch.status}</Badge></div>
                  <p className="mt-1 font-kt-mono text-xs text-kt-on-surface-variant">{new Date(batch.periodStart).toLocaleDateString('fr-MA')} – {new Date(batch.periodEnd).toLocaleDateString('fr-MA')} · {batch.payables.length} entrées</p>
                </div>
                <div className="grid grid-cols-3 gap-8 text-right">
                  <Metric label="Brut" value={batch.grossAmountMad} />
                  <Metric label="Commission" value={batch.commissionAmountMad} />
                  <Metric label="Net salles" value={batch.netAmountMad} />
                </div>
                {nextStatus[batch.status] && <Button disabled={busy} onClick={() => advance(batch)}>{nextStatus[batch.status]}</Button>}
              </div>
            </Card>
          ))}
          {batches.length === 0 && <Card><p className="text-center font-kt-mono text-sm text-kt-on-surface-variant">Aucun lot de règlement.</p></Card>}
        </div>
      </div>
    </>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return <div><p className="font-kt-mono text-[10px] uppercase text-kt-on-surface-variant">{label}</p><p className="font-kt-display text-xl font-bold text-white">{value.toLocaleString('fr-MA')} MAD</p></div>;
}
