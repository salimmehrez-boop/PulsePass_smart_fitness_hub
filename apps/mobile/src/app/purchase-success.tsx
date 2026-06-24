import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Button, Typography, kineticTokens } from '@pulsepass/ui';
import { useWalletStore } from '../../stores/wallet';

export default function PurchaseSuccessScreen() {
  const router = useRouter();
  const { balance } = useWalletStore();

  return (
    <View style={styles.container}>
      <Typography variant="headline" style={styles.title}>
        Achat réussi !
      </Typography>
      <Typography variant="body">
        Tes crédits sont maintenant disponibles dans ton wallet.
      </Typography>
      <Typography variant="title" style={styles.balance}>
        Solde actuel : {balance} crédits
      </Typography>
      <Button title="Explorer les salles" onPress={() => router.replace('/(tabs)/explore')} />
      <Button
        title="Retour à l'accueil"
        onPress={() => router.replace('/(tabs)')}
        variant="ghost"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: kineticTokens.colors.background,
    padding: kineticTokens.spacing.lg,
    gap: kineticTokens.spacing.lg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    color: kineticTokens.colors.success,
  },
  balance: {
    color: kineticTokens.colors.primary,
  },
});
