import { useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView, ActivityIndicator, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { Card, Typography, kineticTokens } from '@pulsepass/ui';
import { getBuddySessions, type BuddySession } from '../lib/auth';

const ACTIVITY_LABELS: Record<string, string> = {
  YOGA: 'Yoga',
  PADEL: 'Padel',
  SWIMMING: 'Natation',
  CROSSFIT: 'CrossFit',
  RUNNING: 'Running',
  PILATES: 'Pilates',
  MUSCULATION: 'Musculation',
  BOXING: 'Boxe',
  DANCE: 'Danse',
};

function formatSlot(startAt: string, endAt: string): string {
  const start = new Date(startAt);
  const end = new Date(endAt);
  const day = start.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
  const time = `${start.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })} – ${end.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`;
  return `${day}, ${time}`;
}

function displayName(user: { firstName: string | null; lastName: string | null }): string {
  if (user.firstName && user.lastName) return `${user.firstName} ${user.lastName[0]}.`;
  return user.firstName ?? 'Utilisateur';
}

export default function BuddySessionsScreen() {
  const router = useRouter();
  const [sessions, setSessions] = useState<BuddySession[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getBuddySessions()
      .then(setSessions)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  function handleContact(otherUserId: string) {
    router.push({ pathname: '/messages/[id]', params: { id: otherUserId } });
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Typography variant="headline">Buddies disponibles</Typography>
      <Typography variant="caption">
        Trouve un partenaire d'entraînement sur le même créneau.
      </Typography>

      {loading ? (
        <ActivityIndicator color={kineticTokens.colors.primary} style={styles.loader} />
      ) : sessions.length === 0 ? (
        <Card style={styles.emptyCard}>
          <Typography variant="body" color={kineticTokens.colors['on-surface-variant']}>
            Aucun buddy disponible pour le moment.
          </Typography>
          <Typography variant="caption">
            Réserve une séance et active la recherche de buddy pour que d'autres te trouvent !
          </Typography>
        </Card>
      ) : (
        sessions.map(session => (
          <TouchableOpacity
            key={session.id}
            onPress={() => handleContact(session.user.id)}
            activeOpacity={0.85}
          >
            <Card style={styles.card}>
              <View style={styles.row}>
                <Typography variant="label" color={kineticTokens.colors.primary}>
                  {ACTIVITY_LABELS[session.slot.activityType] ?? session.slot.activityType}
                </Typography>
                <Typography variant="label" color={kineticTokens.colors['on-surface-variant']}>
                  👤 {displayName(session.user)}
                </Typography>
              </View>
              <Typography variant="title">{session.slot.facility.name}</Typography>
              <Typography variant="body" color={kineticTokens.colors['on-surface-variant']}>
                {formatSlot(session.slot.startAt, session.slot.endAt)}
              </Typography>
              <Typography variant="caption" color={kineticTokens.colors['on-surface-variant']}>
                {session.slot.facility.address}
              </Typography>
              <Typography variant="label" color={kineticTokens.colors.tertiary}>
                Contacter →
              </Typography>
            </Card>
          </TouchableOpacity>
        ))
      )}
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
    gap: kineticTokens.spacing.lg,
    paddingBottom: kineticTokens.spacing.xl * 2,
  },
  loader: {
    marginTop: kineticTokens.spacing.xl,
  },
  emptyCard: {
    gap: kineticTokens.spacing.sm,
  },
  card: {
    gap: kineticTokens.spacing.sm,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});
