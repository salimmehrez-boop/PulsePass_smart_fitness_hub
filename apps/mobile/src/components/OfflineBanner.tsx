import { View, StyleSheet } from 'react-native';
import { Typography, kineticTokens } from '@pulsepass/ui';
import { useNetworkStatus } from '../hooks/useNetworkStatus';

export function OfflineBanner() {
  const { isOffline } = useNetworkStatus();

  if (!isOffline) {
    return null;
  }

  return (
    <View style={styles.container}>
      <Typography variant="caption" style={styles.text}>
        Mode hors ligne — certaines données peuvent ne pas être à jour.
      </Typography>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: kineticTokens.colors.error,
    paddingHorizontal: kineticTokens.spacing.md,
    paddingVertical: kineticTokens.spacing.sm,
  },
  text: {
    color: kineticTokens.colors['on-error'],
    textAlign: 'center',
  },
});
