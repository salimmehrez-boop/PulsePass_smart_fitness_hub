'use client';

import { useEffect, useState } from 'react';
import { Shell } from '@/components/layout/Shell';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { PageSkeleton } from '@/components/ui/PageSkeleton';
import {
  getWallet, getTransactions, getCreditPackages,
  createPurchaseIntent, simulatePurchase,
  type Wallet, type Transaction, type CreditPackage,
} from '@pulsepass/api-client';
import '@/lib/api';
import {
  Coins, ArrowDownCircle, ArrowUpCircle, RefreshCcw,
  Zap, TrendingUp, ShoppingCart, AlertCircle,
} from 'lucide-react';

const TX_META: Record<string, { label: string; variant: 'success' | 'info' | 'error' | 'default'; icon: React.ElementType }> = {
  PURCHASE:   { label: 'Achat', variant: 'success', icon: ShoppingCart },
  CREDIT:     { label: 'Crédit', variant: 'success', icon: ArrowDownCircle },
  DEBIT:      { label: 'Réservation', variant: 'error', icon: ArrowUpCircle },
  DEDUCTION:  { label: 'Déduction', variant: 'error', icon: ArrowUpCircle },
  REFUND:     { label: 'Remboursement', variant: 'info', icon: RefreshCcw },
  BONUS:      { label: 'Bonus', variant: 'success', icon: Zap },
  ADJUSTMENT: { label: 'Ajustement', variant: 'default', icon: TrendingUp },
};

export default function WalletPage() {
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [packages, setPackages] = useState<CreditPackage[]>([]);
  const [loading, setLoading] = useState(true);
  const [purchasing, setPurchasing] = useState<string | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const [w, t, p] = await Promise.all([
          getWallet().catch(() => null),
          getTransactions().catch(() => [] as Transaction[]),
          getCreditPackages().catch(() => [] as CreditPackage[]),
        ]);
        setWallet(w);
        setTransactions(t);
        setPackages(p);
      } finally { setLoading(false); }
    }
    load();
  }, []);

  async function handlePurchase(packageId: string) {
    setPurchasing(packageId);
    setError('');
    try {
      const intent = await createPurchaseIntent(packageId);
      window.open(intent.paymentUrl, '_blank');
      await simulatePurchase(packageId);
      const [w, t] = await Promise.all([
        getWallet().catch(() => null),
        getTransactions().catch(() => [] as Transaction[]),
      ]);
      setWallet(w);
      setTransactions(t);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur de paiement');
    } finally { setPurchasing(null); }
  }

  if (loading) {
    return (
      <Shell>
        <PageHeader title="Portefeuille" subtitle="Chargement..." />
        <div className="p-8"><PageSkeleton cards={1} rows={4} /></div>
      </Shell>
    );
  }

  const balance = wallet?.balance ?? 0;

  return (
    <Shell>
      <PageHeader title="Portefeuille" subtitle="Crédits & transactions" />

      <div className="grid gap-8 p-8 lg:grid-cols-3">
        {/* Left: balance + transactions */}
        <div className="lg:col-span-2 space-y-6">
          {/* Balance hero */}
          <div className="relative overflow-hidden rounded-2xl border border-kt-primary/20 bg-gradient-to-br from-kt-surface-mid to-kt-surface p-6">
            {/* Ambient glow */}
            <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-kt-primary/10 blur-3xl" aria-hidden="true" />
            <div className="relative flex items-end justify-between gap-4">
              <div>
                <p className="font-kt-mono text-xs font-bold uppercase tracking-widest text-kt-on-surface-variant">
                  Solde disponible
                </p>
                <p className="mt-1 font-kt-display text-6xl font-extrabold text-kt-primary tabular-nums leading-none">
                  {balance.toLocaleString('fr-FR')}
                </p>
                <p className="mt-2 font-kt-mono text-sm text-kt-on-surface-variant">crédits</p>
              </div>
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-kt-primary/15">
                <Coins size={28} className="text-kt-primary" aria-hidden="true" />
              </div>
            </div>
            <div className="relative mt-5 grid grid-cols-3 gap-2 border-t border-kt-border pt-4">
              {[
                ['Entreprise', wallet?.employerBalance ?? 0],
                ['Personnel', wallet?.employeeBalance ?? 0],
                ['Bonus', wallet?.promotionalBalance ?? 0],
              ].map(([label, value]) => (
                <div key={String(label)}>
                  <p className="font-kt-mono text-[10px] uppercase text-kt-on-surface-variant">{label}</p>
                  <p className="font-kt-display text-lg font-bold text-white">{Number(value)} MAD</p>
                </div>
              ))}
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-3 rounded-xl border border-kt-error/30 bg-kt-error/10 px-4 py-3">
              <AlertCircle size={16} className="shrink-0 text-kt-error" aria-hidden="true" />
              <p className="font-kt-mono text-xs text-kt-error">{error}</p>
            </div>
          )}

          {/* Transactions */}
          <div>
            <h3 className="mb-4 font-kt-display text-lg font-bold text-white">Historique</h3>
            {transactions.length === 0 ? (
              <Card>
                <p className="text-center font-kt-mono text-sm text-kt-on-surface-variant">
                  Aucune transaction pour le moment.
                </p>
              </Card>
            ) : (
              <div className="overflow-hidden rounded-2xl border border-kt-border">
                <div className="divide-y divide-kt-border bg-kt-surface-mid">
                  {transactions.slice(0, 20).map((t) => {
                    const meta = TX_META[t.type] ?? TX_META.ADJUSTMENT;
                    const TxIcon = meta.icon;
                    const isDebit = t.type === 'DEBIT';
                    return (
                      <div key={t.id} className="flex items-center gap-4 px-5 py-4 transition-colors hover:bg-kt-surface-high">
                        <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                          !isDebit ? 'bg-kt-success/15 text-kt-success' : 'bg-kt-error/15 text-kt-error'
                        }`}>
                          <TxIcon size={16} aria-hidden="true" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-kt-body text-sm font-semibold text-white">{meta.label}</p>
                          <p className="font-kt-mono text-xs text-kt-on-surface-variant">
                            {new Date(t.createdAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })}
                            {t.fundingSource ? ` · ${t.fundingSource === 'EMPLOYER' ? 'Entreprise' : t.fundingSource === 'EMPLOYEE' ? 'Personnel' : 'Bonus'}` : ''}
                          </p>
                        </div>
                        <span className={`font-kt-display text-base font-extrabold tabular-nums ${!isDebit ? 'text-kt-success' : 'text-kt-error'}`}>
                          {isDebit ? '-' : '+'}{t.amount} <span className="font-kt-mono text-xs font-normal text-kt-on-surface-variant">{t.currency}</span>
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: credit packages */}
        <div className="space-y-4">
          <h3 className="font-kt-display text-lg font-bold text-white">Recharger</h3>
          {packages.length === 0 ? (
            <Card><p className="font-kt-mono text-xs text-kt-on-surface-variant">Aucun forfait disponible.</p></Card>
          ) : (
            packages.map((pkg, idx) => {
              const isPopular = idx === 1;
              return (
                <div
                  key={pkg.id}
                  className={`relative overflow-hidden rounded-2xl border p-5 transition-all duration-200 ${
                    isPopular
                      ? 'border-kt-primary/40 bg-kt-surface-mid shadow-[0_0_24px_-4px_rgba(195,244,0,0.12)]'
                      : 'border-kt-border bg-kt-surface hover:border-kt-primary/20'
                  }`}
                >
                  {isPopular && (
                    <>
                      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-kt-primary to-transparent" aria-hidden="true" />
                      <span className="absolute right-4 top-3 rounded-full bg-kt-primary/20 px-2 py-0.5 font-kt-mono text-[10px] font-bold uppercase tracking-wider text-kt-primary">
                        Populaire
                      </span>
                    </>
                  )}
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-kt-display text-2xl font-extrabold text-kt-primary tabular-nums">
                      {pkg.credits.toLocaleString('fr-FR')}
                    </span>
                    <span className="font-kt-mono text-sm text-kt-on-surface-variant">crédits</span>
                  </div>
                  {pkg.bonusCredits > 0 && (
                    <div className="mt-1 flex items-center gap-1.5">
                      <Zap size={11} className="text-kt-success" aria-hidden="true" />
                      <span className="font-kt-mono text-xs font-semibold text-kt-success">
                        +{pkg.bonusCredits} crédits bonus
                      </span>
                    </div>
                  )}
                  <div className="mt-3 flex items-center justify-between">
                    <span className="font-kt-mono text-lg font-bold text-white tabular-nums">
                      {(pkg.price / 100).toFixed(0)} {pkg.currency.toUpperCase()}
                    </span>
                    <span className="font-kt-mono text-[10px] text-kt-on-surface-variant">
                      {(pkg.price / 100 / pkg.credits).toFixed(2)} MAD/crédit
                    </span>
                  </div>
                  <Button
                    className="mt-4 w-full"
                    variant={isPopular ? 'primary' : 'secondary'}
                    size="sm"
                    leftIcon={<ShoppingCart size={13} />}
                    onClick={() => handlePurchase(pkg.id)}
                    disabled={purchasing === pkg.id}
                  >
                    {purchasing === pkg.id ? 'Redirection...' : 'Acheter'}
                  </Button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </Shell>
  );
}
