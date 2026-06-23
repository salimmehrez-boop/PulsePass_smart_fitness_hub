import { useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Card, Typography, kineticTokens } from '@pulsepass/ui';
import { getPartnerCheckIns, type PartnerCheckIn } from '../../lib/auth';

function formatTime(iso: string): string {
  return new Date(iso).toLocaleString('fr-FR', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function PartnerCheckInsScreen() {
  const [checkIns, setCheckIns] = useState<PartnerCheckIn[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getPartnerCheckIns()
      .then(setCheckIns)
      .catch(() => setError('Impossible de charger les check-ins.'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Typography variant="headline">Check-ins</Typography>

      {error && (
        <Typography variant="caption" color={kineticTokens.colors.error}>
          {error}
        </Typography>
      )}

      {loading && <Typography variant="caption">Chargement...</Typography>}

      {!loading && checkIns.length === 0 && (
        <Card style={styles.emptyCard}>
          <Typography variant="body">Aucun check-in enregistré.</Typography>
        </Card>
      )}

      {checkIns.map(checkIn => (
        <Card key={checkIn.id} style={styles.checkInCard}>
          <View style={styles.row}>
            <Typography variant="title">{checkIn.user.firstName ?? checkIn.user.email}</Typography>
            <Typography variant="label" color={kineticTokens.colors.success}>
              {checkIn.creditsDeducted} CR
            </Typography>
          </View>
          <Typography variant="body">{checkIn.facility.name}</Typography>
          <Typography variant="caption" color={kineticTokens.colors['on-surface-variant']}>
            {checkIn.activityType} • {formatTime(checkIn.checkedInAt)}
          </Typography>
        </Card>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: kineticTokens.colors.background,
  },
  content: {
    padding: kineticTokens.spacing.lg,
    gap: kineticTokens.spacing.md,
    paddingBottom: kineticTokens.spacing.xl * 2,
  },
  checkInCard: {
    gap: kineticTokens.spacing.sm,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  emptyCard: {
    alignItems: 'center',
    padding: kineticTokens.spacing.xl,
  },
});
