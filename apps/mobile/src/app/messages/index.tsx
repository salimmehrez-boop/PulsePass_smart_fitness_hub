import { useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView, ActivityIndicator, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { Card, Typography, kineticTokens } from '@pulsepass/ui';
import { getConversations, type Conversation } from '../../lib/auth';

function displayName(user: { firstName: string | null; lastName: string | null }): string {
  if (user.firstName && user.lastName) return `${user.firstName} ${user.lastName}`;
  return user.firstName ?? 'Utilisateur';
}

function formatTime(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const isToday = d.toDateString() === now.toDateString();
  if (isToday) return d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
}

export default function MessagesScreen() {
  const router = useRouter();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getConversations()
      .then(setConversations)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Typography variant="headline">Messages</Typography>

      {loading ? (
        <ActivityIndicator color={kineticTokens.colors.primary} style={styles.loader} />
      ) : conversations.length === 0 ? (
        <Card style={styles.emptyCard}>
          <Typography variant="body" color={kineticTokens.colors['on-surface-variant']}>
            Aucune conversation.
          </Typography>
          <Typography variant="caption">
            Contacte un buddy depuis la liste des séances disponibles.
          </Typography>
        </Card>
      ) : (
        conversations.map(conv => (
          <TouchableOpacity
            key={conv.conversationId}
            onPress={() =>
              router.push({ pathname: '/messages/[id]', params: { id: conv.otherUser.id } })
            }
            activeOpacity={0.85}
          >
            <Card style={styles.convCard}>
              <View style={styles.row}>
                <Typography variant="title" style={styles.name}>
                  {displayName(conv.otherUser)}
                </Typography>
                <Typography variant="caption" color={kineticTokens.colors['on-surface-variant']}>
                  {formatTime(conv.lastMessage.createdAt)}
                </Typography>
              </View>
              <View style={styles.row}>
                <Typography
                  variant="body"
                  color={
                    conv.unreadCount > 0
                      ? kineticTokens.colors['on-surface']
                      : kineticTokens.colors['on-surface-variant']
                  }
                  style={styles.preview}
                >
                  {conv.lastMessage.content}
                </Typography>
                {conv.unreadCount > 0 && (
                  <View style={styles.badge}>
                    <Typography variant="label" color={kineticTokens.colors['on-primary']}>
                      {conv.unreadCount}
                    </Typography>
                  </View>
                )}
              </View>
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
    gap: kineticTokens.spacing.md,
    paddingBottom: kineticTokens.spacing.xl * 2,
  },
  loader: {
    marginTop: kineticTokens.spacing.xl,
  },
  emptyCard: {
    gap: kineticTokens.spacing.sm,
  },
  convCard: {
    gap: kineticTokens.spacing.sm,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: kineticTokens.spacing.sm,
  },
  name: {
    flex: 1,
  },
  preview: {
    flex: 1,
  },
  badge: {
    backgroundColor: kineticTokens.colors.primary,
    borderRadius: kineticTokens.radius.full,
    minWidth: 22,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: kineticTokens.spacing.xs,
  },
});
