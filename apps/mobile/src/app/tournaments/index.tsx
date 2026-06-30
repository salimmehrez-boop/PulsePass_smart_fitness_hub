import { useState, useCallback, useEffect } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Typography, kineticTokens } from '@pulsepass/ui';
import { MaterialIcons } from '@expo/vector-icons';
import { api } from '../../lib/api';

type TournamentStatus = 'DRAFT' | 'OPEN' | 'ONGOING' | 'COMPLETED' | 'CANCELLED';
type TournamentSport =
  | 'PADEL'
  | 'TENNIS'
  | 'BADMINTON'
  | 'SQUASH'
  | 'TABLE_TENNIS'
  | 'FOOTBALL'
  | 'BASKETBALL'
  | 'VOLLEYBALL';
type TournamentFormat = 'ROUND_ROBIN' | 'SINGLE_ELIMINATION' | 'GROUPS_THEN_FINAL';

interface Tournament {
  id: string;
  name: string;
  sport: TournamentSport;
  format: TournamentFormat;
  status: TournamentStatus;
  startAt: string;
  endAt: string;
  address?: string;
  price: number;
  maxParticipants: number;
  placesLeft: number;
  creator: { id: string; firstName: string | null; lastName: string | null };
}

const SPORT_LABELS: Record<TournamentSport, string> = {
  PADEL: 'Padel',
  TENNIS: 'Tennis',
  BADMINTON: 'Badminton',
  SQUASH: 'Squash',
  TABLE_TENNIS: 'Tennis de table',
  FOOTBALL: 'Football',
  BASKETBALL: 'Basketball',
  VOLLEYBALL: 'Volleyball',
};

const FORMAT_LABELS: Record<TournamentFormat, string> = {
  ROUND_ROBIN: 'Round Robin',
  SINGLE_ELIMINATION: 'Élimination directe',
  GROUPS_THEN_FINAL: 'Groupes + Finale',
};

const STATUS_COLORS: Record<TournamentStatus, string> = {
  DRAFT: '#666',
  OPEN: '#297E2D',
  ONGOING: '#0072EE',
  COMPLETED: '#444',
  CANCELLED: '#93000a',
};

const STATUS_LABELS: Record<TournamentStatus, string> = {
  DRAFT: 'Brouillon',
  OPEN: 'Inscriptions ouvertes',
  ONGOING: 'En cours',
  COMPLETED: 'Terminé',
  CANCELLED: 'Annulé',
};

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function formatPrice(price: number) {
  if (price === 0) return 'Gratuit';
  return `${(price / 100).toFixed(2)} €`;
}

function TournamentCard({
  tournament,
  onPress,
}: {
  tournament: Tournament;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.85}>
      <View style={styles.cardHeader}>
        <View style={styles.sportBadge}>
          <Typography variant="label" style={styles.sportBadgeText}>
            {SPORT_LABELS[tournament.sport].toUpperCase()}
          </Typography>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: STATUS_COLORS[tournament.status] }]}>
          <Typography variant="label" style={styles.statusText}>
            {STATUS_LABELS[tournament.status].toUpperCase()}
          </Typography>
        </View>
      </View>

      <Typography variant="title" style={styles.cardTitle} numberOfLines={2}>
        {tournament.name}
      </Typography>

      <Typography variant="body" style={styles.formatText}>
        {FORMAT_LABELS[tournament.format]}
      </Typography>

      <View style={styles.metaRow}>
        <MaterialIcons name="calendar-today" size={12} color={kineticTokens.colors['on-surface-variant']} />
        <Typography variant="body" style={styles.metaText}>
          {formatDate(tournament.startAt)}
        </Typography>
      </View>

      {tournament.address && (
        <View style={styles.metaRow}>
          <MaterialIcons name="location-on" size={12} color={kineticTokens.colors['on-surface-variant']} />
          <Typography variant="body" style={styles.metaText} numberOfLines={1}>
            {tournament.address}
          </Typography>
        </View>
      )}

      <View style={styles.cardFooter}>
        <Typography variant="label" style={[styles.price, tournament.price === 0 && { color: '#297E2D' }]}>
          {formatPrice(tournament.price)}
        </Typography>
        <View style={styles.placesChip}>
          <Typography variant="label" style={styles.placesText}>
            {tournament.placesLeft} / {tournament.maxParticipants} PLACES
          </Typography>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const SPORT_FILTERS: Array<{ value: TournamentSport | null; label: string }> = [
  { value: null, label: 'Tous' },
  { value: 'PADEL', label: 'Padel' },
  { value: 'TENNIS', label: 'Tennis' },
  { value: 'FOOTBALL', label: 'Football' },
  { value: 'BASKETBALL', label: 'Basketball' },
];

export default function TournamentsScreen() {
  const router = useRouter();
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedSport, setSelectedSport] = useState<TournamentSport | null>(null);

  const load = useCallback(async (sport: TournamentSport | null = selectedSport) => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ status: 'OPEN' });
      if (sport) params.set('sport', sport);
      const data = (await api.get(`/tournaments?${params.toString()}`)) as {
        items: Tournament[];
      };
      setTournaments(data.items);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur de chargement');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [selectedSport]);

  useEffect(() => {
    void load();
  }, [load]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    void load();
  }, [load]);

  const onSportChange = useCallback((sport: TournamentSport | null) => {
    setSelectedSport(sport);
    void load(sport);
  }, [load]);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <MaterialIcons name="arrow-back" size={24} color={kineticTokens.colors['on-surface']} />
        </TouchableOpacity>
        <Typography variant="headline" style={styles.headerTitle}>
          Ligues & Tournois
        </Typography>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
      >
        {SPORT_FILTERS.map(f => (
          <TouchableOpacity
            key={f.label}
            style={[styles.filterChip, selectedSport === f.value && styles.filterChipActive]}
            onPress={() => onSportChange(f.value)}
          >
            <Typography
              variant="label"
              style={[styles.filterChipText, selectedSport === f.value && { color: '#000' }]}
            >
              {f.label}
            </Typography>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {loading && !refreshing ? (
        <View style={styles.centered}>
          <ActivityIndicator color={kineticTokens.colors['primary-container']} />
        </View>
      ) : error ? (
        <View style={styles.centered}>
          <Typography variant="body" style={styles.errorText}>
            {error}
          </Typography>
          <TouchableOpacity style={styles.retryBtn} onPress={() => load()}>
            <Typography variant="label" style={styles.retryText}>
              RÉESSAYER
            </Typography>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={tournaments}
          keyExtractor={t => t.id}
          renderItem={({ item }) => (
            <TournamentCard
              tournament={item}
              onPress={() => router.push(`/tournaments/${item.id}` as never)}
            />
          )}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={kineticTokens.colors['primary-container']}
            />
          }
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <View style={styles.centered}>
              <MaterialIcons name="emoji-events" size={48} color={kineticTokens.colors['on-surface-variant']} />
              <Typography variant="body" style={styles.emptyText}>
                Aucun tournoi disponible
              </Typography>
            </View>
          }
        />
      )}

      <TouchableOpacity style={styles.fab} onPress={() => router.push('/tournaments/create' as never)}>
        <MaterialIcons name="add" size={28} color="#000" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#031427' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 56,
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 12,
  },
  backBtn: { padding: 4 },
  headerTitle: { color: kineticTokens.colors['on-surface'], fontSize: 22, fontWeight: '700' },
  filterRow: { paddingHorizontal: 16, paddingVertical: 10, gap: 8, alignItems: 'center' },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: '#1b2b3f',
    backgroundColor: '#0b1c30',
  },
  filterChipActive: {
    backgroundColor: kineticTokens.colors['primary-container'],
    borderColor: kineticTokens.colors['primary-container'],
  },
  filterChipText: { color: kineticTokens.colors['on-surface-variant'], fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  list: { padding: 16, gap: 12 },
  card: {
    backgroundColor: '#0b1c30',
    borderRadius: 16,
    padding: 16,
    gap: 8,
    borderWidth: 1,
    borderColor: '#1b2b3f',
  },
  cardHeader: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  sportBadge: {
    backgroundColor: '#0072EE',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  sportBadgeText: { color: '#fff', fontSize: 10 },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4 },
  statusText: { color: '#fff', fontSize: 10 },
  cardTitle: { color: kineticTokens.colors['on-surface'], fontSize: 16, fontWeight: '600' },
  formatText: { color: kineticTokens.colors['on-surface-variant'], fontSize: 13 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { color: kineticTokens.colors['on-surface-variant'], fontSize: 12 },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 },
  price: { color: kineticTokens.colors['on-surface'], fontSize: 14, fontWeight: '600' },
  placesChip: {
    backgroundColor: '#2C2C2E',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  placesText: { color: kineticTokens.colors['on-surface-variant'], fontSize: 10 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32, gap: 12 },
  errorText: { color: '#FF6B42', textAlign: 'center' },
  retryBtn: {
    backgroundColor: kineticTokens.colors['primary-container'],
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  retryText: { color: '#000', fontWeight: '700' },
  emptyText: { color: kineticTokens.colors['on-surface-variant'], textAlign: 'center', marginTop: 12 },
  fab: {
    position: 'absolute',
    bottom: 32,
    right: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: kineticTokens.colors['primary-container'],
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
  },
});
