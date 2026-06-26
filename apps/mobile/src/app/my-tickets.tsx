import { useEffect, useState, useCallback } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Typography, kineticTokens } from '@pulsepass/ui';
import { MaterialIcons } from '@expo/vector-icons';
import { api } from '../lib/api';

interface Ticket {
  id: string;
  status: 'CONFIRMED' | 'CHECKED_IN';
  bibNumber: string | null;
  waveGroup: string | null;
  checkedInAt: string | null;
  isPast: boolean;
  event: {
    id: string;
    title: string;
    startAt: string;
    endAt: string;
    address: string;
    coverPhotoUrl: string | null;
    category: string;
    activityType: string;
  };
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('fr-FR', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function TicketCard({ ticket, onPress }: { ticket: Ticket; onPress: () => void }) {
  const isCheckedIn = ticket.status === 'CHECKED_IN' || Boolean(ticket.checkedInAt);
  const isPast = ticket.isPast;

  return (
    <TouchableOpacity
      style={[styles.ticketCard, isPast && styles.ticketCardPast]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      {/* Top strip */}
      <View style={styles.ticketStrip}>
        <View style={styles.ticketStripLeft}>
          <MaterialIcons
            name="confirmation-number"
            size={14}
            color={
              isCheckedIn
                ? kineticTokens.colors['primary-container']
                : kineticTokens.colors['on-surface-variant']
            }
          />
          <Typography
            variant="label"
            style={[
              styles.ticketStatus,
              isCheckedIn && { color: kineticTokens.colors['primary-container'] },
            ]}
          >
            {isCheckedIn ? 'CHECK-IN EFFECTUÉ' : isPast ? 'PASSÉ' : 'CONFIRMÉ'}
          </Typography>
        </View>
        {ticket.bibNumber && (
          <Typography variant="label" style={styles.bibNumber}>
            #{ticket.bibNumber}
          </Typography>
        )}
      </View>

      {/* Content */}
      <View style={styles.ticketContent}>
        <Typography variant="title" style={styles.eventTitle} numberOfLines={2}>
          {ticket.event.title}
        </Typography>

        <View style={styles.ticketMeta}>
          <View style={styles.metaRow}>
            <MaterialIcons
              name="event"
              size={13}
              color={kineticTokens.colors['on-surface-variant']}
            />
            <Typography variant="body" style={styles.metaText}>
              {formatDate(ticket.event.startAt)}
            </Typography>
          </View>
          <View style={styles.metaRow}>
            <MaterialIcons
              name="location-on"
              size={13}
              color={kineticTokens.colors['on-surface-variant']}
            />
            <Typography variant="body" style={styles.metaText} numberOfLines={1}>
              {ticket.event.address}
            </Typography>
          </View>
          {ticket.waveGroup && (
            <View style={styles.metaRow}>
              <MaterialIcons
                name="groups"
                size={13}
                color={kineticTokens.colors['on-surface-variant']}
              />
              <Typography variant="body" style={styles.metaText}>
                Vague {ticket.waveGroup}
              </Typography>
            </View>
          )}
        </View>
      </View>

      {/* Footer */}
      {!isPast && (
        <View style={styles.ticketFooter}>
          <MaterialIcons
            name="qr-code"
            size={14}
            color={kineticTokens.colors['primary-container']}
          />
          <Typography variant="label" style={styles.footerText}>
            VOIR LE QR PASS
          </Typography>
          <MaterialIcons
            name="chevron-right"
            size={16}
            color={kineticTokens.colors['primary-container']}
          />
        </View>
      )}
    </TouchableOpacity>
  );
}

export default function MyTicketsScreen() {
  const router = useRouter();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchTickets = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = (await api.get('/users/me/tickets')) as { tickets: Ticket[] };
      setTickets(data.tickets);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Erreur de chargement.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTickets();
  }, [fetchTickets]);

  const upcoming = tickets.filter(t => !t.isPast);
  const past = tickets.filter(t => t.isPast);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.headerBack} onPress={() => router.back()}>
          <MaterialIcons name="arrow-back" size={22} color={kineticTokens.colors['on-surface']} />
        </TouchableOpacity>
        <Typography variant="label" style={styles.headerTitle}>
          MES BILLETS
        </Typography>
        <View style={{ width: 36 }} />
      </View>

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={kineticTokens.colors['primary-container']} />
        </View>
      ) : error ? (
        <View style={styles.centered}>
          <MaterialIcons name="error-outline" size={48} color={kineticTokens.colors.error} />
          <Typography variant="body" style={styles.errorText}>
            {error}
          </Typography>
          <TouchableOpacity style={styles.retryBtn} onPress={fetchTickets}>
            <Typography variant="label" style={styles.retryText}>
              RÉESSAYER
            </Typography>
          </TouchableOpacity>
        </View>
      ) : tickets.length === 0 ? (
        <View style={styles.centered}>
          <MaterialIcons
            name="confirmation-number"
            size={64}
            color={kineticTokens.colors['surface-container-high']}
          />
          <Typography variant="title" style={styles.emptyTitle}>
            Aucun billet
          </Typography>
          <Typography variant="body" style={styles.emptyText}>
            Inscrivez-vous à un événement pour voir vos billets ici.
          </Typography>
          <TouchableOpacity style={styles.retryBtn} onPress={() => router.push('/events')}>
            <Typography variant="label" style={styles.retryText}>
              EXPLORER LES ÉVÉNEMENTS
            </Typography>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={[
            ...(upcoming.length > 0 ? [{ type: 'header', title: 'À VENIR', key: 'h1' }] : []),
            ...upcoming.map(t => ({ type: 'ticket', ticket: t, key: t.id })),
            ...(past.length > 0 ? [{ type: 'header', title: 'PASSÉS', key: 'h2' }] : []),
            ...past.map(t => ({ type: 'ticket', ticket: t, key: t.id })),
          ]}
          keyExtractor={item => item.key}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => {
            if (item.type === 'header') {
              return (
                <Typography variant="label" style={styles.sectionHeader}>
                  {(item as { title: string }).title}
                </Typography>
              );
            }
            const { ticket } = item as { ticket: Ticket };
            return (
              <TicketCard
                ticket={ticket}
                onPress={() => {
                  if (!ticket.isPast) {
                    router.push(`/events/${ticket.event.id}/pass`);
                  }
                }}
              />
            );
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: kineticTokens.colors.background },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    padding: 32,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'ios' ? 56 : 20,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: kineticTokens.colors['surface-container-high'],
  },
  headerBack: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  headerTitle: {
    color: kineticTokens.colors['on-surface'],
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 1.5,
  },

  list: { padding: 16, gap: 12 },

  sectionHeader: {
    color: kineticTokens.colors['on-surface-variant'],
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.5,
    marginTop: 8,
    marginBottom: 4,
  },

  ticketCard: {
    backgroundColor: kineticTokens.colors['surface-container'],
    borderRadius: 12,
    borderWidth: 1,
    borderColor: kineticTokens.colors['surface-container-high'],
    overflow: 'hidden',
  },
  ticketCardPast: { opacity: 0.6 },

  ticketStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: kineticTokens.colors['surface-container-high'],
  },
  ticketStripLeft: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  ticketStatus: {
    color: kineticTokens.colors['on-surface-variant'],
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1,
  },
  bibNumber: {
    color: kineticTokens.colors['primary-container'],
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },

  ticketContent: { padding: 14, gap: 10 },
  eventTitle: { color: kineticTokens.colors['on-surface'], fontSize: 16, fontWeight: '700' },
  ticketMeta: { gap: 6 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  metaText: { color: kineticTokens.colors['on-surface-variant'], fontSize: 12, flex: 1 },

  ticketFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: kineticTokens.colors['surface-container-high'],
  },
  footerText: {
    flex: 1,
    color: kineticTokens.colors['primary-container'],
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },

  errorText: { color: kineticTokens.colors['on-surface-variant'], textAlign: 'center', fontSize: 14 },
  retryBtn: {
    marginTop: 8,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: kineticTokens.colors['primary-container'],
  },
  retryText: { color: '#000', fontWeight: '800', fontSize: 11, letterSpacing: 0.8 },

  emptyTitle: { color: kineticTokens.colors['on-surface'], fontSize: 18, fontWeight: '700', textAlign: 'center' },
  emptyText: { color: kineticTokens.colors['on-surface-variant'], fontSize: 13, textAlign: 'center', lineHeight: 20 },
});
