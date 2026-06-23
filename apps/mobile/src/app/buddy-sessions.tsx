import { useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView, ActivityIndicator, TouchableOpacity, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { Card, Typography, kineticTokens } from '@pulsepass/ui';
import { getBuddySessions, blockUser, reportUser, type BuddySession, type ReportReason } from '../lib/auth';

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
  const day = start.toLocaleDateString('fr-FR', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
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

  function handleLongPress(session: BuddySession) {
    const userName = session.user.firstName ?? 'cet utilisateur';
    Alert.alert(userName, 'Que souhaitez-vous faire ?', [
      { text: 'Contacter', onPress: () => handleContact(session.user.id) },
      {
        text: 'Signaler',
        onPress: () => handleReport(session.user.id, userName),
      },
      {
        text: 'Bloquer',
        style: 'destructive',
        onPress: () => handleBlock(session),
      },
      { text: 'Annuler', style: 'cancel' },
    ]);
  }

  function handleReport(userId: string, userName: string) {
    const REASONS: { label: string; value: ReportReason }[] = [
      { label: 'Spam', value: 'SPAM' },
      { label: 'Harcèlement', value: 'HARASSMENT' },
      { label: 'Contenu inapproprié', value: 'INAPPROPRIATE_CONTENT' },
      { label: 'Faux profil', value: 'FAKE_PROFILE' },
      { label: 'Autre', value: 'OTHER' },
    ];

    Alert.alert(
      `Signaler ${userName}`,
      'Choisissez la raison du signalement :',
      [
        ...REASONS.map(r => ({
          text: r.label,
          onPress: () =>
            reportUser(userId, r.value)
              .then(() =>
                Alert.alert('Signalement envoyé', 'Notre équipe examinera votre signalement.')
              )
              .catch(() => Alert.alert('Erreur', 'Impossible d\'envoyer le signalement.')),
        })),
        { text: 'Annuler', style: 'cancel' },
      ]
    );
  }

  function handleBlock(session: BuddySession) {
    const userName = session.user.firstName ?? 'cet utilisateur';
    Alert.alert(
      `Bloquer ${userName} ?`,
      'Vous ne verrez plus ses sessions buddy ni ses messages.',
      [
        {
          text: 'Bloquer',
          style: 'destructive',
          onPress: () =>
            blockUser(session.user.id)
              .then(() => setSessions(prev => prev.filter(s => s.id !== session.id)))
              .catch(() => Alert.alert('Erreur', 'Impossible de bloquer cet utilisateur.')),
        },
        { text: 'Annuler', style: 'cancel' },
      ]
    );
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
            onLongPress={() => handleLongPress(session)}
            delayLongPress={400}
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
