import { useEffect, useState } from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { StyleSheet, ScrollView, View, Platform } from 'react-native';
import { Button, Typography, Card, kineticTokens } from '@pulsepass/ui';
import {
  createPurchaseIntent,
  simulatePurchase,
  getCreditPackages,
  type CreditPackage,
} from '../../lib/auth';
import { useWalletStore } from '../../stores/wallet';

let StripePaymentSheet: typeof import('@stripe/stripe-react-native') | null = null;
if (Platform.OS !== 'web') {
  StripePaymentSheet = require('@stripe/stripe-react-native');
}

export default function CheckoutScreen() {
  const router = useRouter();
  const { packageId } = useLocalSearchParams<{ packageId: string }>();
  const { setBalance } = useWalletStore();
  const [pkg, setPkg] = useState<CreditPackage | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [clientSecret, setClientSecret] = useState<string | null>(null);

  useEffect(() => {
    if (!packageId) {
      setError('Aucun forfait sélectionné.');
      return;
    }

    getCreditPackages()
      .then(packages => {
        const found = packages.find(p => p.id === packageId);
        if (found) {
          setPkg(found);
        } else {
          setError('Forfait introuvable.');
        }
      })
      .catch(() => setError('Impossible de charger le forfait.'));
  }, [packageId]);

  async function preparePayment() {
    if (!packageId) return;
    setError(null);
    setIsLoading(true);

    try {
      const intent = await createPurchaseIntent(packageId);
      setClientSecret(intent.clientSecret);

      if (Platform.OS !== 'web' && StripePaymentSheet) {
        const { error: initError } = await StripePaymentSheet.initPaymentSheet({
          paymentIntentClientSecret: intent.clientSecret,
          merchantDisplayName: 'PulsePass',
        });

        if (initError) {
          setError(initError.message);
        }
      }
    } catch {
      setError('Impossible de préparer le paiement.');
    } finally {
      setIsLoading(false);
    }
  }

  async function handlePay() {
    if (!packageId) return;
    setError(null);
    setIsLoading(true);

    try {
      if (Platform.OS === 'web' || !clientSecret || !StripePaymentSheet) {
        const wallet = await simulatePurchase(packageId);
        setBalance(wallet.balance);
        router.replace('/purchase-success');
        return;
      }

      const { error: paymentError } = await StripePaymentSheet.presentPaymentSheet();

      if (paymentError) {
        setError(paymentError.message);
        setIsLoading(false);
        return;
      }

      const wallet = await simulatePurchase(packageId);
      setBalance(wallet.balance);
      router.replace('/purchase-success');
    } catch {
      setError('Le paiement a échoué.');
      setIsLoading(false);
    }
  }

  if (!pkg) {
    return (
      <View style={styles.container}>
        <Typography variant="caption" color={kineticTokens.colors.error}>
          {error ?? 'Chargement...'}
        </Typography>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Typography variant="headline" style={styles.title}>
        Paiement
      </Typography>

      <Card style={styles.summary}>
        <Typography variant="title">{pkg.credits} crédits</Typography>
        {pkg.bonusCredits > 0 && (
          <Typography variant="caption" color={kineticTokens.colors.success}>
            + {pkg.bonusCredits} offerts
          </Typography>
        )}
        <Typography variant="body">
          Prix : {(pkg.price / 100).toFixed(2)} {pkg.currency.toUpperCase()}
        </Typography>
      </Card>

      {!clientSecret && (
        <Button title="Préparer le paiement" onPress={preparePayment} loading={isLoading} />
      )}

      {clientSecret && <Button title="Payer" onPress={handlePay} loading={isLoading} />}

      {error && (
        <Typography variant="caption" color={kineticTokens.colors.error}>
          {error}
        </Typography>
      )}

      <Button title="Annuler" onPress={() => router.back()} variant="ghost" />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: kineticTokens.colors.background,
    padding: kineticTokens.spacing.lg,
    gap: kineticTokens.spacing.lg,
    paddingBottom: kineticTokens.spacing.xl * 2,
  },
  title: {
    color: kineticTokens.colors.primary,
  },
  summary: {
    gap: kineticTokens.spacing.sm,
  },
});
