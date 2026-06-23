import { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import { AppHeader } from '../../components/AppHeader';
import { api } from '../../lib/api';

const BG = '#131313';
const SURFACE = '#201f1f';
const STROKE = '#333333';
const LIME = '#ccff00';
const ON_SURFACE = '#e5e2e1';
const ON_VAR = '#c4c9ac';
const BLUE = '#0072EE';
const RED = '#FF6B42';

type RegistrationStatus =
  | 'PENDING_DOCUMENTS'
  | 'PENDING_PAYMENT'
  | 'CONFIRMED'
  | 'WAITLISTED'
  | 'CANCELLED';

interface EventRef {
  id: string;
  title: string;
  startAt: string;
  address: string;
  category: string;
  coverPhotoUrl: string | null;
  status: string;
}

interface Registration {
  id: string;
  eventId: string;
  status: RegistrationStatus;
  bibNumber: string | null;
  waveGroup: string | null;
  createdAt: string;
  event: EventRef;
}

const STATUS_CONFIG: Record<RegistrationStatus, { label: string; color: string; icon: string }> = {
  CONFIRMED: { label: 'CONFIRMÉ', color: LIME, icon: 'check-circle' },
  PENDING_PAYMENT: { label: 'PAIEMENT', color: '#FFB74D', icon: 'payment' },
  PENDING_DOCUMENTS: { label: 'DOCUMENTS', color: BLUE, icon: 'description' },
  WAITLISTED: { label: "LISTE D'ATTENTE", color: ON_VAR, icon: 'hourglass-top' },
  CANCELLED: { label: 'ANNULÉ', color: RED, icon: 'cancel' },
};

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('fr-FR', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).toUpperCase();
}

function categoryAccent(category: string): string {
  return category === 'OFFICIAL_COMPETITION' ? LIME : BLUE;
}

function TicketCard({ reg, onPress }: { reg: Registration; onPress: () => void }) {
  const status = STATUS_CONFIG[reg.status] ?? STATUS_CONFIG.CONFIRMED;
  const accent = categoryAccent(reg.event.category);
  const isConfirmed = reg.status === 'CONFIRMED';

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.85}>
      {/* Top accent bar */}
      <View style={[styles.cardAccent, { backgroundColor: accent }]} />

      <View style={styles.cardBody}>
        {/* Status + category */}
        <View style={styles.cardTopRow}>
          <View style={[styles.statusPill, { backgroundColor: status.color + '22', borderColor: status.color + '55' }]}>
            <MaterialIcons name={status.icon as never} size={12} color={status.color} />
            <Text style={[styles.statusText, { color: status.color }]}>{status.label}</Text>
          </View>
          <Text style={[styles.categoryText, { color: accent }]}>
            {reg.event.category === 'OFFICIAL_COMPETITION' ? 'COMPÉTITION' : 'SOCIAL'}
          </Text>
        </View>

        {/* Event title */}
        <Text style={styles.title} numberOfLines={2}>{reg.event.title.toUpperCase()}</Text>

        {/* Date + location */}
        <View style={styles.infoRow}>
          <MaterialIcons name="calendar-today" size={13} color={ON_VAR} />
          <Text style={styles.infoText}>{formatDate(reg.event.startAt)}</Text>
        </View>
        <View style={styles.infoRow}>
          <MaterialIcons name="location-on" size={13} color={ON_VAR} />
          <Text style={styles.infoText} numberOfLines={1}>{reg.event.address}</Text>
        </View>

        {/* Bib number if confirmed */}
        {reg.bibNumber && (
          <View style={styles.bibRow}>
            <Text style={styles.bibLabel}>DOSSARD</Text>
            <Text style={styles.bibValue}>#{reg.bibNumber}</Text>
          </View>
        )}

        {/* Divider + actions */}
        <View style={styles.divider} />
        <View style={styles.actions}>
          {isConfirmed ? (
            <TouchableOpacity style={styles.passBtn} onPress={onPress}>
              <MaterialIcons name="qr-code" size={16} color="#000" />
              <Text style={styles.passBtnText}>VOIR MON PASS</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity style={styles.detailBtn} onPress={onPress}>
              <Text style={styles.detailBtnText}>VOIR DÉTAILS</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={styles.eventBtn}
            onPress={onPress}
          >
            <MaterialIcons name="event" size={18} color={ON_VAR} />
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );
}

export default function TicketsScreen() {
  const router = useRouter();
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const data = (await api.get('/events/me/registrations')) as { registrations: Registration[] };
      setRegistrations(data.registrations);
    } catch {
      setError('Impossible de charger vos tickets.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { fetch(); }, [fetch]);

  const handlePress = useCallback((reg: Registration) => {
    if (reg.status === 'CONFIRMED') {
      router.push(`/events/${reg.eventId}/pass` as any);
    } else {
      router.push(`/events/${reg.eventId}` as any);
    }
  }, [router]);

  const confirmed = registrations.filter(r => r.status === 'CONFIRMED');
  const pending = registrations.filter(r => r.status !== 'CONFIRMED' && r.status !== 'CANCELLED');
  const past = registrations.filter(r => r.status === 'CANCELLED');

  return (
    <View style={styles.root}>
      <AppHeader title="MES TICKETS" />

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator color={LIME} size="large" />
        </View>
      ) : error ? (
        <View style={styles.centered}>
          <MaterialIcons name="error-outline" size={48} color={STROKE} />
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={() => fetch()}>
            <Text style={styles.retryText}>RÉESSAYER</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={registrations}
          keyExtractor={r => r.id}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => fetch(true)} tintColor={LIME} colors={[LIME]} />
          }
          ListHeaderComponent={
            registrations.length > 0 ? (
              <View style={styles.statsRow}>
                <View style={styles.statCard}>
                  <Text style={styles.statValue}>{confirmed.length}</Text>
                  <Text style={styles.statLabel}>CONFIRMÉS</Text>
                </View>
                <View style={[styles.statCard, { borderColor: '#FFB74D55' }]}>
                  <Text style={[styles.statValue, { color: '#FFB74D' }]}>{pending.length}</Text>
                  <Text style={styles.statLabel}>EN ATTENTE</Text>
                </View>
                <View style={[styles.statCard, { borderColor: '#33333' }]}>
                  <Text style={[styles.statValue, { color: ON_VAR }]}>{past.length}</Text>
                  <Text style={styles.statLabel}>ANNULÉS</Text>
                </View>
              </View>
            ) : null
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <MaterialIcons name="confirmation-number" size={56} color={STROKE} />
              <Text style={styles.emptyTitle}>Aucun ticket</Text>
              <Text style={styles.emptySubtitle}>
                Inscrivez-vous à un événement pour voir vos tickets ici.
              </Text>
              <TouchableOpacity
                style={styles.browseBtn}
                onPress={() => router.push('/(tabs)/events' as any)}
              >
                <Text style={styles.browseBtnText}>VOIR LES ÉVÉNEMENTS</Text>
              </TouchableOpacity>
            </View>
          }
          renderItem={({ item }) => (
            <TicketCard reg={item} onPress={() => handlePress(item)} />
          )}
          ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: BG },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 32 },
  list: { padding: 16, paddingBottom: 100 },

  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 20,
  },
  statCard: {
    flex: 1,
    backgroundColor: SURFACE,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: LIME + '44',
    padding: 12,
    alignItems: 'center',
    gap: 4,
  },
  statValue: { color: LIME, fontSize: 22, fontWeight: '800' },
  statLabel: { color: ON_VAR, fontSize: 8, fontWeight: '700', letterSpacing: 0.5 },

  card: {
    backgroundColor: SURFACE,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: STROKE,
    overflow: 'hidden',
  },
  cardAccent: { height: 3, width: '100%' },
  cardBody: { padding: 16, gap: 10 },

  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 9999,
    borderWidth: 1,
  },
  statusText: { fontSize: 9, fontWeight: '800', letterSpacing: 0.5 },
  categoryText: { fontSize: 9, fontWeight: '800', letterSpacing: 0.5 },

  title: {
    color: ON_SURFACE,
    fontSize: 16,
    fontWeight: '800',
    lineHeight: 22,
    letterSpacing: -0.2,
  },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  infoText: { color: ON_VAR, fontSize: 12, flex: 1 },

  bibRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: LIME + '15',
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  bibLabel: { color: ON_VAR, fontSize: 9, fontWeight: '700', letterSpacing: 0.5 },
  bibValue: { color: LIME, fontSize: 16, fontWeight: '800' },

  divider: { height: 1, backgroundColor: STROKE },
  actions: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  passBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: LIME,
    borderRadius: 8,
    paddingVertical: 12,
  },
  passBtnText: { color: '#000', fontSize: 11, fontWeight: '800', letterSpacing: 0.8 },
  detailBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: STROKE,
    borderRadius: 8,
    paddingVertical: 12,
  },
  detailBtnText: { color: ON_VAR, fontSize: 11, fontWeight: '700', letterSpacing: 0.5 },
  eventBtn: {
    width: 44,
    height: 44,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: STROKE,
    alignItems: 'center',
    justifyContent: 'center',
  },

  empty: { alignItems: 'center', gap: 12, paddingTop: 60 },
  emptyTitle: { color: ON_SURFACE, fontSize: 18, fontWeight: '800' },
  emptySubtitle: { color: ON_VAR, fontSize: 13, textAlign: 'center', lineHeight: 20 },
  browseBtn: {
    backgroundColor: LIME,
    borderRadius: 8,
    paddingHorizontal: 24,
    paddingVertical: 14,
    marginTop: 8,
  },
  browseBtnText: { color: '#000', fontSize: 11, fontWeight: '800', letterSpacing: 0.8 },

  errorText: { color: ON_VAR, fontSize: 14, textAlign: 'center' },
  retryBtn: {
    backgroundColor: SURFACE,
    borderRadius: 8,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: STROKE,
  },
  retryText: { color: ON_SURFACE, fontSize: 11, fontWeight: '700', letterSpacing: 0.5 },
});
