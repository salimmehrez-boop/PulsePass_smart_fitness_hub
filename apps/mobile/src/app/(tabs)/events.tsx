import { useState, useCallback, useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  TextInput,
  Modal,
  ScrollView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import * as Location from 'expo-location';
import { Typography, kineticTokens } from '@pulsepass/ui';
import { MaterialIcons } from '@expo/vector-icons';
import {
  type Event,
  type EventCategory,
  type EventLevel,
  type EventActivityType,
  type EventSortBy,
  CATEGORY_LABELS,
  LEVEL_LABELS,
  ACTIVITY_LABELS,
} from '../../types/events';
import { useEventsFeed } from '../../hooks/useEventsFeed';

// ─── Types ─────────────────────────────────────────────────────────────────

interface ActiveFilters {
  category: EventCategory | null;
  level: EventLevel | null;
  activityType: EventActivityType | null;
  search: string;
  maxPrice: number | null;
  startFrom: string | null;
  startTo: string | null;
  sortBy: EventSortBy;
  radiusKm: number | null;
  lat: number | null;
  lng: number | null;
}

const DEFAULT_FILTERS: ActiveFilters = {
  category: null,
  level: null,
  activityType: null,
  search: '',
  maxPrice: null,
  startFrom: null,
  startTo: null,
  sortBy: 'date',
  radiusKm: null,
  lat: null,
  lng: null,
};

// ─── Helpers ────────────────────────────────────────────────────────────────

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
  return new Date(iso).toLocaleDateString('fr-FR', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

// ─── EventCard ──────────────────────────────────────────────────────────────

function EventCard({
  event,
  onPress,
}: {
  event: Event & { distanceKm?: number };
  onPress: () => void;
}) {
  const isFull = event.placesLeft === 0 || event.status === 'FULL';

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.85}>
      <View style={styles.cardImage}>
        <MaterialIcons name="image" size={28} color={kineticTokens.colors['on-surface-variant']} />
        {(event as { distanceKm?: number }).distanceKm !== undefined && (
          <View style={styles.distanceBadge}>
            <Typography variant="label" style={styles.distanceBadgeText}>
              {(event as { distanceKm?: number }).distanceKm} km
            </Typography>
          </View>
        )}
      </View>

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

        <View style={styles.metaRow}>
          <MaterialIcons
            name="calendar-today"
            size={12}
            color={kineticTokens.colors['on-surface-variant']}
          />
          <Typography variant="body" style={styles.metaText}>
            {formatDate(event.startAt)}
          </Typography>
        </View>
        <View style={styles.metaRow}>
          <MaterialIcons
            name="location-on"
            size={12}
            color={kineticTokens.colors['on-surface-variant']}
          />
          <Typography variant="body" style={styles.metaText} numberOfLines={1}>
            {event.address}
          </Typography>
        </View>

        <View style={styles.cardFooter}>
          <Typography
            variant="label"
            style={[styles.price, event.price === 0 && { color: '#297E2D' }]}
          >
            {formatPrice(event.price)}
          </Typography>
          {isFull ? (
            <View style={[styles.placesChip, { backgroundColor: '#93000a' }]}>
              <Typography variant="label" style={styles.pillText}>
                COMPLET
              </Typography>
            </View>
          ) : (
            <View style={styles.placesChip}>
              <Typography variant="label" style={styles.pillText}>
                {event.placesLeft} PLACE{event.placesLeft > 1 ? 'S' : ''} RESTANTE
                {event.placesLeft > 1 ? 'S' : ''}
              </Typography>
            </View>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
}

// ─── FilterChip ─────────────────────────────────────────────────────────────

function FilterChip({
  label,
  active,
  onPress,
  color,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
  color?: string;
}) {
  return (
    <TouchableOpacity
      style={[
        styles.chip,
        active && {
          backgroundColor: color ?? kineticTokens.colors['primary-container'],
          borderColor: color ?? kineticTokens.colors['primary-container'],
        },
      ]}
      onPress={onPress}
    >
      <Typography variant="label" style={[styles.chipText, active && { color: '#000' }]}>
        {label}
      </Typography>
    </TouchableOpacity>
  );
}

// ─── AdvancedFiltersModal ────────────────────────────────────────────────────

const ACTIVITY_OPTIONS: { value: EventActivityType; label: string }[] = Object.entries(
  ACTIVITY_LABELS
).map(([value, label]) => ({ value: value as EventActivityType, label }));

const RADIUS_OPTIONS = [5, 10, 25, 50];

const SORT_OPTIONS: { value: EventSortBy; label: string }[] = [
  { value: 'date', label: 'Date (prochains)' },
  { value: 'price', label: 'Prix (croissant)' },
  { value: 'popularity', label: 'Popularité' },
];

function AdvancedFiltersModal({
  visible,
  filters,
  onApply,
  onClose,
}: {
  visible: boolean;
  filters: ActiveFilters;
  onApply: (f: ActiveFilters) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<ActiveFilters>(filters);

  useEffect(() => {
    if (visible) setDraft(filters);
  }, [visible, filters]);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <TouchableOpacity onPress={onClose}>
            <MaterialIcons name="close" size={24} color={kineticTokens.colors['on-surface']} />
          </TouchableOpacity>
          <Typography variant="title" style={styles.modalTitle}>
            Filtres avancés
          </Typography>
          <TouchableOpacity onPress={() => setDraft(DEFAULT_FILTERS)}>
            <Typography variant="label" style={styles.resetLink}>
              Réinitialiser
            </Typography>
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.modalContent}>
          {/* Sort */}
          <Typography variant="label" style={styles.modalSectionLabel}>
            TRIER PAR
          </Typography>
          <View style={styles.chipRow}>
            {SORT_OPTIONS.map(o => (
              <FilterChip
                key={o.value}
                label={o.label}
                active={draft.sortBy === o.value}
                onPress={() => setDraft(d => ({ ...d, sortBy: o.value }))}
              />
            ))}
          </View>

          {/* Activity type */}
          <Typography variant="label" style={styles.modalSectionLabel}>
            TYPE D'ACTIVITÉ
          </Typography>
          <View style={styles.chipRow}>
            {ACTIVITY_OPTIONS.map(o => (
              <FilterChip
                key={o.value}
                label={o.label}
                active={draft.activityType === o.value}
                onPress={() =>
                  setDraft(d => ({
                    ...d,
                    activityType: d.activityType === o.value ? null : o.value,
                  }))
                }
              />
            ))}
          </View>

          {/* Level */}
          <Typography variant="label" style={styles.modalSectionLabel}>
            NIVEAU
          </Typography>
          <View style={styles.chipRow}>
            {(['BEGINNER', 'INTERMEDIATE', 'EXPERT'] as EventLevel[]).map(l => (
              <FilterChip
                key={l}
                label={LEVEL_LABELS[l]}
                active={draft.level === l}
                color={levelColor(l)}
                onPress={() => setDraft(d => ({ ...d, level: d.level === l ? null : l }))}
              />
            ))}
          </View>

          {/* Radius */}
          <Typography variant="label" style={styles.modalSectionLabel}>
            DISTANCE MAX
          </Typography>
          <View style={styles.chipRow}>
            <FilterChip
              label="Illimité"
              active={draft.radiusKm === null}
              onPress={() => setDraft(d => ({ ...d, radiusKm: null }))}
            />
            {RADIUS_OPTIONS.map(r => (
              <FilterChip
                key={r}
                label={`${r} km`}
                active={draft.radiusKm === r}
                onPress={() => setDraft(d => ({ ...d, radiusKm: r }))}
              />
            ))}
          </View>

          {/* Max price */}
          <Typography variant="label" style={styles.modalSectionLabel}>
            PRIX MAX (€)
          </Typography>
          <View style={styles.chipRow}>
            <FilterChip
              label="Gratuit"
              active={draft.maxPrice === 0}
              onPress={() => setDraft(d => ({ ...d, maxPrice: d.maxPrice === 0 ? null : 0 }))}
            />
            {[20, 50, 100].map(p => (
              <FilterChip
                key={p}
                label={`< ${p} €`}
                active={draft.maxPrice === p * 100}
                onPress={() =>
                  setDraft(d => ({ ...d, maxPrice: d.maxPrice === p * 100 ? null : p * 100 }))
                }
              />
            ))}
          </View>
        </ScrollView>

        <View style={styles.modalFooter}>
          <TouchableOpacity
            style={styles.applyBtn}
            onPress={() => {
              onApply(draft);
              onClose();
            }}
          >
            <Typography variant="label" style={styles.applyBtnText}>
              APPLIQUER LES FILTRES
            </Typography>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

// ─── Main Screen ─────────────────────────────────────────────────────────────

export default function EventsScreen() {
  const router = useRouter();
  const [filters, setFilters] = useState<ActiveFilters>(DEFAULT_FILTERS);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [locating, setLocating] = useState(false);
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [searchInput, setSearchInput] = useState('');

  // Debounce search input
  useEffect(() => {
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => {
      setFilters(f => ({ ...f, search: searchInput }));
    }, 400);
    return () => {
      if (searchTimer.current) clearTimeout(searchTimer.current);
    };
  }, [searchInput]);

  const feedFilters = {
    category: filters.category ?? undefined,
    level: filters.level ?? undefined,
    activityType: filters.activityType ?? undefined,
    search: filters.search || undefined,
    maxPrice: filters.maxPrice ?? undefined,
    startFrom: filters.startFrom ?? undefined,
    startTo: filters.startTo ?? undefined,
    sortBy: filters.sortBy,
    radiusKm: filters.radiusKm ?? undefined,
    lat: filters.lat ?? undefined,
    lng: filters.lng ?? undefined,
  };

  const { items, loading, refreshing, loadingMore, error, load, refresh, loadMore } =
    useEventsFeed(feedFilters);

  useEffect(() => {
    load();
  }, [load]);

  const requestLocation = useCallback(async () => {
    if (filters.lat !== null) {
      // Toggle off
      setFilters(f => ({ ...f, lat: null, lng: null, radiusKm: null }));
      return;
    }
    setLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setFilters(f => ({
        ...f,
        lat: loc.coords.latitude,
        lng: loc.coords.longitude,
        radiusKm: f.radiusKm ?? 10,
      }));
    } finally {
      setLocating(false);
    }
  }, [filters.lat]);

  const activeFilterCount = [
    filters.category,
    filters.level,
    filters.activityType,
    filters.maxPrice !== null,
    filters.radiusKm !== null,
    filters.startFrom,
    filters.sortBy !== 'date',
  ].filter(Boolean).length;

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Typography variant="headline" style={styles.headerTitle}>
          Événements
        </Typography>
      </View>

      {/* Sub-tabs */}
      <View style={styles.subTabBar}>
        <TouchableOpacity style={[styles.subTab, styles.subTabActive]}>
          <Typography variant="label" style={styles.subTabTextActive}>
            ÉVÉNEMENTS
          </Typography>
        </TouchableOpacity>
        <TouchableOpacity style={styles.subTab} onPress={() => router.push('/tournaments' as never)}>
          <Typography variant="label" style={styles.subTabText}>
            LIGUES
          </Typography>
        </TouchableOpacity>
      </View>

      {/* Search bar */}
      <View style={styles.searchRow}>
        <View style={styles.searchBox}>
          <MaterialIcons
            name="search"
            size={20}
            color={kineticTokens.colors['on-surface-variant']}
          />
          <TextInput
            style={styles.searchInput}
            placeholder="Rechercher un événement, un lieu..."
            placeholderTextColor={kineticTokens.colors['on-surface-variant']}
            value={searchInput}
            onChangeText={setSearchInput}
            returnKeyType="search"
            clearButtonMode="while-editing"
          />
          {searchInput.length > 0 && Platform.OS === 'android' && (
            <TouchableOpacity onPress={() => setSearchInput('')}>
              <MaterialIcons
                name="clear"
                size={18}
                color={kineticTokens.colors['on-surface-variant']}
              />
            </TouchableOpacity>
          )}
        </View>
        <TouchableOpacity
          style={[styles.filterBtn, activeFilterCount > 0 && styles.filterBtnActive]}
          onPress={() => setShowAdvanced(true)}
        >
          <MaterialIcons
            name="tune"
            size={20}
            color={activeFilterCount > 0 ? '#000' : kineticTokens.colors['on-surface']}
          />
          {activeFilterCount > 0 && (
            <View style={styles.filterBadge}>
              <Typography variant="label" style={styles.filterBadgeText}>
                {activeFilterCount}
              </Typography>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {/* Quick filter chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipsRow}
      >
        <FilterChip
          label="Tous"
          active={filters.category === null}
          onPress={() => setFilters(f => ({ ...f, category: null }))}
        />
        <FilterChip
          label="Compétition"
          active={filters.category === 'OFFICIAL_COMPETITION'}
          color={kineticTokens.colors['primary-container']}
          onPress={() =>
            setFilters(f => ({
              ...f,
              category: f.category === 'OFFICIAL_COMPETITION' ? null : 'OFFICIAL_COMPETITION',
            }))
          }
        />
        <FilterChip
          label="Social"
          active={filters.category === 'SOCIAL_LEISURE'}
          color="#0072EE"
          onPress={() =>
            setFilters(f => ({
              ...f,
              category: f.category === 'SOCIAL_LEISURE' ? null : 'SOCIAL_LEISURE',
            }))
          }
        />
        <FilterChip
          label="Gratuit"
          active={filters.maxPrice === 0}
          onPress={() => setFilters(f => ({ ...f, maxPrice: f.maxPrice === 0 ? null : 0 }))}
        />
        <TouchableOpacity
          style={[styles.chip, filters.lat !== null && styles.chipLocationActive]}
          onPress={requestLocation}
          disabled={locating}
        >
          {locating ? (
            <ActivityIndicator size={12} color="#000" />
          ) : (
            <MaterialIcons
              name="my-location"
              size={14}
              color={filters.lat !== null ? '#000' : kineticTokens.colors['on-surface-variant']}
            />
          )}
          <Typography
            variant="label"
            style={[styles.chipText, filters.lat !== null && { color: '#000' }]}
          >
            {filters.lat !== null ? `Près de moi (${filters.radiusKm} km)` : 'Près de moi'}
          </Typography>
        </TouchableOpacity>
      </ScrollView>

      {/* List */}
      {loading ? (
        <ActivityIndicator
          style={styles.loader}
          color={kineticTokens.colors['primary-container']}
          size="large"
        />
      ) : (
        <FlatList
          data={items as (Event & { distanceKm?: number })[]}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={refresh}
              tintColor={kineticTokens.colors['primary-container']}
            />
          }
          onEndReached={loadMore}
          onEndReachedThreshold={0.3}
          ListFooterComponent={
            loadingMore ? (
              <ActivityIndicator
                style={{ marginVertical: 16 }}
                color={kineticTokens.colors['primary-container']}
              />
            ) : null
          }
          renderItem={({ item }) => (
            <EventCard event={item} onPress={() => router.push(`/events/${item.id}` as never)} />
          )}
          ListEmptyComponent={
            <View style={styles.empty}>
              {error ? (
                <>
                  <MaterialIcons
                    name="wifi-off"
                    size={48}
                    color={kineticTokens.colors['on-surface-variant']}
                  />
                  <Typography variant="body" style={styles.emptyText}>
                    {error}
                  </Typography>
                  <TouchableOpacity style={styles.retryBtn} onPress={load}>
                    <Typography variant="label" style={styles.retryText}>
                      Réessayer
                    </Typography>
                  </TouchableOpacity>
                </>
              ) : (
                <>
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
                      setFilters(DEFAULT_FILTERS);
                      setSearchInput('');
                    }}
                  >
                    <Typography variant="label" style={styles.resetLink}>
                      Réinitialiser les filtres
                    </Typography>
                  </TouchableOpacity>
                </>
              )}
            </View>
          }
        />
      )}

      {/* Advanced filters modal */}
      <AdvancedFiltersModal
        visible={showAdvanced}
        filters={filters}
        onApply={setFilters}
        onClose={() => setShowAdvanced(false)}
      />
    </View>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: kineticTokens.colors.background },

  header: { paddingHorizontal: 16, paddingTop: 56, paddingBottom: 8 },
  headerTitle: { color: kineticTokens.colors['on-surface'], fontSize: 24, fontWeight: '700' },

  subTabBar: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    marginBottom: 4,
    gap: 4,
  },
  subTab: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: kineticTokens.colors['surface-container-high'],
  },
  subTabActive: {
    backgroundColor: kineticTokens.colors['primary-container'],
    borderColor: kineticTokens.colors['primary-container'],
  },
  subTabText: { color: kineticTokens.colors['on-surface-variant'], fontSize: 11, letterSpacing: 0.5 },
  subTabTextActive: { color: '#000', fontSize: 11, letterSpacing: 0.5 },

  searchRow: { flexDirection: 'row', paddingHorizontal: 16, paddingBottom: 10, gap: 8 },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: kineticTokens.colors['surface-container'],
    borderRadius: 8,
    borderWidth: 1,
    borderColor: kineticTokens.colors['surface-container-high'],
    paddingHorizontal: 12,
    gap: 8,
    height: 44,
  },
  searchInput: {
    flex: 1,
    color: kineticTokens.colors['on-surface'],
    fontSize: 14,
    fontFamily: 'Montserrat',
  },
  filterBtn: {
    width: 44,
    height: 44,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: kineticTokens.colors['surface-container-high'],
    backgroundColor: kineticTokens.colors['surface-container'],
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterBtnActive: {
    backgroundColor: kineticTokens.colors['primary-container'],
    borderColor: kineticTokens.colors['primary-container'],
  },
  filterBadge: {
    position: 'absolute',
    top: 2,
    right: 2,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#FF6B42',
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterBadgeText: { color: '#fff', fontSize: 8, fontWeight: '800' },

  chipsRow: { paddingHorizontal: 16, paddingBottom: 10, gap: 8, flexDirection: 'row' },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: kineticTokens.colors['surface-container-high'],
    backgroundColor: 'transparent',
  },
  chipLocationActive: {
    backgroundColor: '#0072EE',
    borderColor: '#0072EE',
  },
  chipText: {
    color: kineticTokens.colors['on-surface-variant'],
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
  },

  list: { padding: 16, gap: 16 },
  loader: { flex: 1, marginTop: 64 },

  card: {
    backgroundColor: kineticTokens.colors['surface-container'],
    borderRadius: 8,
    borderWidth: 1,
    borderColor: kineticTokens.colors['surface-container-high'],
    overflow: 'hidden',
  },
  cardImage: {
    height: 130,
    backgroundColor: kineticTokens.colors['surface-container-high'],
    alignItems: 'center',
    justifyContent: 'center',
  },
  distanceBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  distanceBadgeText: { color: '#fff', fontSize: 10, fontWeight: '700' },

  cardBody: { padding: 14, gap: 7 },
  cardBadges: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  pill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 9999 },
  pillText: { color: '#000', fontSize: 9, fontWeight: '700', letterSpacing: 0.8 },
  cardTitle: {
    color: kineticTokens.colors['on-surface'],
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 21,
  },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { color: kineticTokens.colors['on-surface-variant'], fontSize: 12, flex: 1 },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 2,
  },
  price: { color: kineticTokens.colors['on-surface'], fontSize: 13, fontWeight: '700' },
  placesChip: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 4,
    backgroundColor: kineticTokens.colors['surface-container-high'],
  },

  empty: { alignItems: 'center', paddingTop: 64, gap: 12 },
  emptyText: { color: kineticTokens.colors['on-surface-variant'], fontSize: 14 },
  resetLink: {
    color: kineticTokens.colors['primary-container'],
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  retryBtn: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: kineticTokens.colors['surface-container-high'],
  },
  retryText: {
    color: kineticTokens.colors['on-surface'],
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
  },

  // Modal
  modalContainer: { flex: 1, backgroundColor: kineticTokens.colors.background },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    paddingTop: 24,
    borderBottomWidth: 1,
    borderBottomColor: kineticTokens.colors['surface-container-high'],
  },
  modalTitle: { color: kineticTokens.colors['on-surface'], fontSize: 18, fontWeight: '700' },
  modalContent: { padding: 20, gap: 12 },
  modalSectionLabel: {
    color: kineticTokens.colors['on-surface-variant'],
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
    marginTop: 8,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  modalFooter: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: kineticTokens.colors['surface-container-high'],
  },
  applyBtn: {
    backgroundColor: kineticTokens.colors['primary-container'],
    borderRadius: 8,
    paddingVertical: 16,
    alignItems: 'center',
  },
  applyBtnText: { color: '#000', fontSize: 13, fontWeight: '800', letterSpacing: 0.8 },
});
