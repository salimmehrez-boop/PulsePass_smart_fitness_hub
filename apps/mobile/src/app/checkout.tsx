import { useEffect, useState } from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { StyleSheet, ScrollView, View, Platform } from 'react-native';
import { Button, Typography, Card, kineticTokens } from '@pulsepass/ui';
import { WebView } from 'react-native-webview';
import {
  createPurchaseIntent,
  simulatePurchase,
  getCreditPackages,
  type CreditPackage,
} from '../../lib/auth';
import { useWalletStore } from '../../stores/wallet';

export default function CheckoutScreen() {
  const router = useRouter();
  const { packageId } = useLocalSearchParams<{ packageId: string }>();
  const { setBalance } = useWalletStore();
  const [pkg, setPkg] = useState<CreditPackage | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [paymentUrl, setPaymentUrl] = useState<string | null>(null);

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

  async function handlePay() {
    if (!packageId) return;
    setError(null);
    setIsLoading(true);

    try {
      if (process.env.NODE_ENV !== 'production') {
        // Dev simulation — no CMI redirect needed
        const wallet = await simulatePurchase(packageId);
        setBalance(wallet.balance);
        router.replace('/purchase-success');
        return;
      }

      const intent = await createPurchaseIntent(packageId);
      setPaymentUrl(intent.paymentUrl);
    } catch {
      setError('Impossible de préparer le paiement.');
    } finally {
      setIsLoading(false);
    }
  }

  // CMI WebView payment page
  if (paymentUrl) {
    return (
      <View style={{ flex: 1, backgroundColor: kineticTokens.colors.background }}>
        <View style={styles.webviewHeader}>
          <Button
            title="Annuler"
            onPress={() => {
              setPaymentUrl(null);
              setError('Paiement annulé.');
            }}
            variant="ghost"
          />
          <Typography variant="label" style={styles.webviewTitle}>
            PAIEMENT CMI
          </Typography>
          <View style={{ width: 80 }} />
        </View>
        <WebView
          source={{ uri: paymentUrl }}
          onNavigationStateChange={async navState => {
            if (navState.url.includes('/cmi/ok')) {
              // CMI callback already updated the DB; refresh wallet balance via simulate
              try {
                const wallet = await simulatePurchase(packageId ?? '');
                setBalance(wallet.balance);
              } catch {
                // balance will sync on next app open
              }
              router.replace('/purchase-success');
            } else if (navState.url.includes('/cmi/fail')) {
              setPaymentUrl(null);
              setError('Paiement refusé. Veuillez réessayer.');
            }
          }}
        />
      </View>
    );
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

      {error && (
        <Typography variant="caption" color={kineticTokens.colors.error}>
          {error}
        </Typography>
      )}

      <Button title="Payer avec CMI" onPress={handlePay} loading={isLoading} />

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
  webviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'ios' ? 56 : 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: kineticTokens.colors['surface-container-high'],
  },
  webviewTitle: {
    color: kineticTokens.colors['on-surface'],
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
  },
});
