'use client';

import { useEffect, useState } from 'react';
import { Shell } from '@/components/layout/Shell';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { getWallet, getTransactions, getCreditPackages, createPurchaseIntent, simulatePurchase, type Wallet, type Transaction, type CreditPackage } from '@pulsepass/api-client';
import '@/lib/api';

export default function WalletPage() {
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [packages, setPackages] = useState<CreditPackage[]>([]);
  const [loading, setLoading] = useState(true);
  const [purchasing, setPurchasing] = useState<string | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    async function fetch() {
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
      } finally {
        setLoading(false);
      }
    }
    fetch();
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
    } finally {
      setPurchasing(null);
    }
  }

  if (loading) {
    return (
      <Shell>
        <PageHeader title="Portefeuille" subtitle="Chargement..." />
        <div className="flex items-center justify-center p-12">
          <p className="font-kt-mono text-sm text-kt-on-surface-variant">Chargement...</p>
        </div>
      </Shell>
    );
  }

  return (
    <Shell>
      <PageHeader title="Portefeuille" />

      <div className="grid gap-8 p-8 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <h2 className="font-kt-display text-lg font-bold text-white">Solde</h2>
            <p className="mt-2 font-kt-display text-5xl font-extrabold text-kt-primary">
              {wallet?.balance ?? 0}
            </p>
            <p className="mt-1 font-kt-mono text-xs text-kt-on-surface-variant">credits disponibles</p>
          </Card>

          {error && (
            <div className="rounded-xl border border-kt-error/30 bg-kt-error/10 px-4 py-3">
              <p className="font-kt-mono text-xs text-kt-error">{error}</p>
            </div>
          )}

          <div>
            <h3 className="font-kt-display text-lg font-bold text-white mb-4">
              Historique des transactions
            </h3>
            {transactions.length === 0 ? (
              <Card>
                <p className="font-kt-mono text-sm text-kt-on-surface-variant">
                  Aucune transaction.
                </p>
              </Card>
            ) : (
              <div className="space-y-3">
                {transactions.slice(0, 20).map((t) => (
                  <Card key={t.id} padding="sm">
                    <div className="flex items-center justify-between">
                      <div>
                        <Badge variant={t.type === 'PURCHASE' ? 'success' : t.type === 'REFUND' ? 'info' : 'default'}>
                          {t.type}
                        </Badge>
                      </div>
                      <span className={`font-kt-mono text-sm font-bold ${t.amount >= 0 ? 'text-kt-success' : 'text-kt-error'}`}>
                        {t.amount > 0 ? '+' : ''}{t.amount} {t.currency}
                      </span>
                    </div>
                    <p className="mt-1 font-kt-mono text-xs text-kt-on-surface-variant">
                      {new Date(t.createdAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </p>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </div>

        <div>
          <Card>
            <h3 className="font-kt-display text-lg font-bold text-white">
              Recharger mes credits
            </h3>
            <div className="mt-4 space-y-3">
              {packages.map((pkg) => (
                <div key={pkg.id} className="rounded-xl border border-kt-border bg-kt-surface p-4">
                  <div className="flex items-center justify-between">
                    <span className="font-kt-display text-lg font-bold text-kt-primary">
                      {pkg.credits} credits
                    </span>
                    <span className="font-kt-mono text-xs text-kt-on-surface-variant">
                      {pkg.price.toFixed(2)} {pkg.currency}
                    </span>
                  </div>
                  {pkg.bonusCredits > 0 && (
                    <p className="mt-1 font-kt-mono text-xs text-kt-success">
                      +{pkg.bonusCredits} credits bonus
                    </p>
                  )}
                  <Button
                    className="mt-3 w-full"
                    variant="secondary"
                    onClick={() => handlePurchase(pkg.id)}
                    disabled={purchasing === pkg.id}
                  >
                    {purchasing === pkg.id ? 'Redirection...' : 'Acheter'}
                  </Button>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </Shell>
  );
}
