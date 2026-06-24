import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { StyleSheet, ScrollView, View } from 'react-native';
import { Button, Typography, Card, kineticTokens } from '@pulsepass/ui';
import { getCreditPackages, type CreditPackage } from '../../lib/auth';

function formatPrice(price: number, currency: string): string {
  const value = price / 100;
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: currency.toUpperCase(),
  }).format(value);
}

export default function PurchaseCreditsScreen() {
  const router = useRouter();
  const [packages, setPackages] = useState<CreditPackage[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getCreditPackages()
      .then(data => {
        setPackages(data);
        setIsLoading(false);
      })
      .catch(() => {
        setError('Impossible de charger les forfaits.');
        setIsLoading(false);
      });
  }, []);

  function handleContinue() {
    if (!selected) return;
    router.push({
      pathname: '/checkout',
      params: { packageId: selected },
    });
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Typography variant="headline" style={styles.title}>
          Recharger mes crédits
        </Typography>
        <Typography variant="caption">Choisis le forfait qui te convient</Typography>
      </View>

      {isLoading && <Typography variant="caption">Chargement...</Typography>}

      {error && (
        <Typography variant="caption" color={kineticTokens.colors.error}>
          {error}
        </Typography>
      )}

      <View style={styles.packages}>
        {packages.map(pkg => (
          <Card
            key={pkg.id}
            style={
              selected === pkg.id
                ? { ...styles.packageCard, ...styles.packageCardSelected }
                : styles.packageCard
            }
          >
            <Button
              title={`${pkg.credits} crédits${pkg.bonusCredits > 0 ? ` + ${pkg.bonusCredits} offerts` : ''}`}
              onPress={() => setSelected(pkg.id)}
              variant="ghost"
            />
            <Typography variant="title" style={styles.price}>
              {formatPrice(pkg.price, pkg.currency)}
            </Typography>
          </Card>
        ))}
      </View>

      <Button title="Continuer" onPress={handleContinue} disabled={!selected} />
      <Button title="Retour" onPress={() => router.back()} variant="ghost" />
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
  header: {
    gap: kineticTokens.spacing.sm,
  },
  title: {
    color: kineticTokens.colors.primary,
  },
  packages: {
    gap: kineticTokens.spacing.md,
  },
  packageCard: {
    padding: kineticTokens.spacing.md,
    gap: kineticTokens.spacing.sm,
  },
  packageCardSelected: {
    borderColor: kineticTokens.colors.primary,
    borderWidth: 2,
  },
  price: {
    color: kineticTokens.colors['on-surface'],
  },
});
