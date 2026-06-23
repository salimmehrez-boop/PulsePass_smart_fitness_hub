import { useEffect, useState, useCallback } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Typography, kineticTokens } from '@pulsepass/ui';
import { MaterialIcons } from '@expo/vector-icons';
import { type Event, type EventCategory, type EventLevel, CATEGORY_LABELS, LEVEL_LABELS } from '../../types/events';
import { apiClient } from '../../lib/auth';

const CATEGORY_FILTERS: { value: EventCategory | null; label: string }[] = [
  { value: null, label: 'Tous' },
  { value: 'OFFICIAL_COMPETITION', label: 'Compétition' },
  { value: 'SOCIAL_LEISURE', label: 'Social' },
];

const LEVEL_FILTERS: { value: EventLevel | null; label: string }[] = [
  { value: null, label: 'Tous niveaux' },
  { value: 'BEGINNER', label: 'Débutant' },
  { value: 'INTERMEDIATE', label: 'Intermédiaire' },
  { value: 'EXPERT', label: 'Expert' },
];

function categoryColor(category: EventCategory) {
  return category === 'OFFICIAL_COMPETITION'
    ? kineticTokens.colors['primary-container']
    : '#0072EE';
}

function levelColor(level: EventLevel) {
  if (level === 'EXPERT') return '#FF6B42';
  if (level === 'INTERMEDIATE') return '#0072EE';
  return '#297E2D';
}

function formatPrice(price: number) {
  if (price === 0) return 'GRATUIT';
  return `${(price / 100).toFixed(2)} €`;
}

function formatDate(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

function EventCard({ event, onPress }: { event: Event; onPress: () => void }) {
  const isFull = event.placesLeft === 0 || event.status === 'FULL';

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.85}>
      {event.coverPhotoUrl ? (
        <View style={styles.cardImagePlaceholder}>
          <MaterialIcons name="image" size={32} color={kineticTokens.colors['on-surface-variant']} />
        </View>
      ) : (
        <View style={styles.cardImagePlaceholder} />
      )}

      <View style={styles.cardBody}>
        <View style={styles.cardBadges}>
          <View style={[styles.pill, { backgroundColor: categoryColor(event.category) }]}>
            <Typography variant="label" style={styles.pillText}>
              {CATEGORY_LABELS[event.category].toUpperCase()}
            </Typography>
          </View>
          <View style={[styles.pill, { backgroundColor: levelColor(event.level) }]}>
            <Typography variant="label" style={styles.pillText}>
              {LEVEL_LABELS[event.level].toUpperCase()}
            </Typography>
          </View>
        </View>

        <Typography variant="title" style={styles.cardTitle} numberOfLines={2}>
          {event.title}
        </Typography>

        <View style={styles.cardMeta}>
          <MaterialIcons name="calendar-today" size={12} color={kineticTokens.colors['on-surface-variant']} />
          <Typography variant="body" style={styles.cardMetaText}>
            {formatDate(event.startAt)}
          </Typography>
        </View>

        <View style={styles.cardMeta}>
          <MaterialIcons name="location-on" size={12} color={kineticTokens.colors['on-surface-variant']} />
          <Typography variant="body" style={styles.cardMetaText} numberOfLines={1}>
            {event.address}
          </Typography>
        </View>

        <View style={styles.cardFooter}>
          <Typography
            variant="label"
            style={[
              styles.priceText,
              event.price === 0 && { color: '#297E2D' },
            ]}
          >
            {formatPrice(event.price)}
          </Typography>

          {isFull ? (
            <View style={[styles.placesChip, { backgroundColor: '#93000a' }]}>
              <Typography variant="label" style={styles.pillText}>COMPLET</Typography>
            </View>
          ) : (
            <View style={styles.placesChip}>
              <Typography variant="label" style={styles.pillText}>
                {event.placesLeft} PLACE{event.placesLeft > 1 ? 'S' : ''} RESTANTE{event.placesLeft > 1 ? 'S' : ''}
              </Typography>
            </View>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
}

export default function EventsScreen() {
  const router = useRouter();
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<EventCategory | null>(null);
  const [selectedLevel, setSelectedLevel] = useState<EventLevel | null>(null);

  const fetchEvents = useCallback(async (refresh = false) => {
    if (refresh) setRefreshing(true);
    else setLoading(true);

    try {
      const params = new URLSearchParams({ status: 'PUBLISHED' });
      if (selectedCategory) params.set('category', selectedCategory);
      if (selectedLevel) params.set('level', selectedLevel);

      const data = await apiClient<{ items: Event[]; nextCursor: string | null }>(
        `/events?${params.toString()}`
      );
      setEvents(data.items);
    } catch {
      setEvents([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [selectedCategory, selectedLevel]);

  useEffect(() => { fetchEvents(); }, [fetchEvents]);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Typography variant="headline" style={styles.headerTitle}>Événements</Typography>
      </View>

      {/* Category filter chips */}
      <View style={styles.filterRow}>
        {CATEGORY_FILTERS.map(f => (
          <TouchableOpacity
            key={f.label}
            style={[
              styles.filterChip,
              selectedCategory === f.value && styles.filterChipActive,
            ]}
            onPress={() => setSelectedCategory(f.value)}
          >
            <Typography
              variant="label"
              style={selectedCategory === f.value ? styles.filterChipTextActive : styles.filterChipText}
            >
              {f.label}
            </Typography>
          </TouchableOpacity>
        ))}
      </View>

      {/* Level filter chips */}
      <View style={styles.filterRow}>
        {LEVEL_FILTERS.map(f => (
          <TouchableOpacity
            key={f.label}
            style={[
              styles.filterChip,
              selectedLevel === f.value && styles.filterChipActive,
            ]}
            onPress={() => setSelectedLevel(f.value)}
          >
            <Typography
              variant="label"
              style={selectedLevel === f.value ? styles.filterChipTextActive : styles.filterChipText}
            >
              {f.label}
            </Typography>
          </TouchableOpacity>
        ))}
      </View>

      {loading ? (
        <ActivityIndicator
          style={styles.loader}
          color={kineticTokens.colors['primary-container']}
        />
      ) : (
        <FlatList
          data={events}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => fetchEvents(true)}
              tintColor={kineticTokens.colors['primary-container']}
            />
          }
          renderItem={({ item }) => (
            <EventCard
              event={item}
              onPress={() => router.push(`/events/${item.id}` as never)}
            />
          )}
          ListEmptyComponent={
            <View style={styles.empty}>
              <MaterialIcons
                name="event-busy"
                size={48}
                color={kineticTokens.colors['on-surface-variant']}
              />
              <Typography variant="body" style={styles.emptyText}>
                Aucun événement trouvé
              </Typography>
              <TouchableOpacity
                onPress={() => {
                  setSelectedCategory(null);
                  setSelectedLevel(null);
                }}
              >
                <Typography variant="label" style={styles.resetText}>
                  Réinitialiser les filtres
                </Typography>
              </TouchableOpacity>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: kineticTokens.colors.background,
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 56,
    paddingBottom: 12,
  },
  headerTitle: {
    color: kineticTokens.colors['on-surface'],
    fontSize: 24,
    fontWeight: '700',
  },
  filterRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 8,
    marginBottom: 8,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: kineticTokens.colors['outline-variant'],
    backgroundColor: 'transparent',
  },
  filterChipActive: {
    backgroundColor: kineticTokens.colors['primary-container'],
    borderColor: kineticTokens.colors['primary-container'],
  },
  filterChipText: {
    color: kineticTokens.colors['on-surface-variant'],
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  filterChipTextActive: {
    color: '#000',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  list: {
    padding: 16,
    gap: 16,
  },
  loader: {
    flex: 1,
    marginTop: 64,
  },
  empty: {
    alignItems: 'center',
    paddingTop: 64,
    gap: 12,
  },
  emptyText: {
    color: kineticTokens.colors['on-surface-variant'],
    fontSize: 14,
  },
  resetText: {
    color: kineticTokens.colors['primary-container'],
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  card: {
    backgroundColor: kineticTokens.colors['surface-container'],
    borderRadius: 8,
    borderWidth: 1,
    borderColor: kineticTokens.colors['surface-container-high'],
    overflow: 'hidden',
  },
  cardImagePlaceholder: {
    height: 140,
    backgroundColor: kineticTokens.colors['surface-container-high'],
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardBody: {
    padding: 16,
    gap: 8,
  },
  cardBadges: {
    flexDirection: 'row',
    gap: 6,
    flexWrap: 'wrap',
  },
  pill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 9999,
  },
  pillText: {
    color: '#000',
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  cardTitle: {
    color: kineticTokens.colors['on-surface'],
    fontSize: 16,
    fontWeight: '700',
    lineHeight: 22,
  },
  cardMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  cardMetaText: {
    color: kineticTokens.colors['on-surface-variant'],
    fontSize: 12,
    flex: 1,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  priceText: {
    color: kineticTokens.colors['on-surface'],
    fontSize: 14,
    fontWeight: '700',
  },
  placesChip: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    backgroundColor: kineticTokens.colors['surface-container-high'],
  },
});
