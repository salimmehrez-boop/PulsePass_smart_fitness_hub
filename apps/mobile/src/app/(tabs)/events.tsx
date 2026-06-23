import { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  TextInput,
  Platform,
  Text,
} from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import { AppHeader } from '../../components/AppHeader';
import {
  type Event,
  type EventCategory,
  CATEGORY_LABELS,
  LEVEL_LABELS,
} from '../../types/events';
import { useEventsFeed } from '../../hooks/useEventsFeed';

const BG = '#131313';
const SURFACE = '#201f1f';
const STROKE = '#333333';
const LIME = '#ccff00';
const ON_SURFACE = '#e5e2e1';
const ON_SURFACE_VAR = '#c4c9ac';
const BLUE = '#0072EE';
const RED = '#FF6B42';
const GREEN = '#297E2D';

function categoryAccent(category: EventCategory): string {
  if (category === 'OFFICIAL_COMPETITION') return LIME;
  return BLUE;
}

function levelColor(level: string): string {
  if (level === 'EXPERT') return RED;
  if (level === 'INTERMEDIATE') return '#4a8eff';
  return GREEN;
}

function formatPrice(price: number): string {
  if (price === 0) return 'GRATUIT';
  return `${(price / 100).toFixed(0)} MAD`;
}

function formatPriceSub(price: number): string {
  if (price === 0) return 'MEMBRE';
  return '/ PERS.';
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('fr-FR', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).toUpperCase();
}

function CardImage({ category }: { category: EventCategory }) {
  const colors: Record<EventCategory, [string, string]> = {
    OFFICIAL_COMPETITION: ['#1a2600', '#2d4400'],
    SOCIAL_LEISURE: ['#001a3a', '#002e68'],
  };
  const [c1, c2] = colors[category] ?? ['#1a1a1a', '#2a2a2a'];

  return (
    <View style={[imgStyles.container, { backgroundColor: c2 }]}>
      <View style={[imgStyles.gradient, { backgroundColor: c1 }]} />
      <MaterialIcons name="image" size={36} color="#333" style={imgStyles.icon} />
      <View style={imgStyles.overlay} />
    </View>
  );
}

const imgStyles = StyleSheet.create({
  container: { width: '100%', height: 200, position: 'relative', justifyContent: 'center', alignItems: 'center' },
  gradient: { ...StyleSheet.absoluteFillObject, opacity: 0.6 },
  icon: { position: 'absolute' },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'transparent',
  },
});

function EventCard({ event, onPress }: { event: Event; onPress: () => void }) {
  const isFull = event.placesLeft === 0 || event.status === 'FULL';
  const accent = categoryAccent(event.category);
  const fillPct = event.capacity > 0
    ? Math.round(((event.capacity - event.placesLeft) / event.capacity) * 100)
    : 0;
  const barColor = isFull ? RED : fillPct >= 90 ? RED : accent;

  const placesLabel = isFull
    ? 'COMPLET'
    : event.placesLeft <= 5
    ? `${event.placesLeft} PLACE${event.placesLeft > 1 ? 'S' : ''} RESTANTE${event.placesLeft > 1 ? 'S' : ''}`
    : `${event.placesLeft} / ${event.capacity}`;

  const placesColor = isFull ? RED : event.placesLeft <= 5 ? RED : accent;

  return (
    <TouchableOpacity
      style={cardStyles.root}
      onPress={onPress}
      activeOpacity={0.9}
      accessibilityRole="button"
      accessibilityLabel={`Voir l'événement ${event.title}`}
    >
      {/* Image area */}
      <View style={cardStyles.imageWrap}>
        <CardImage category={event.category} />
        {/* Gradient bottom */}
        <View style={cardStyles.imageGradient} />
        {/* Badges */}
        <View style={cardStyles.badges}>
          <View style={[cardStyles.badge, { backgroundColor: accent }]}>
            <Text style={[cardStyles.badgeText, { color: accent === LIME ? '#000' : '#fff' }]}>
              {CATEGORY_LABELS[event.category].toUpperCase()}
            </Text>
          </View>
          <View style={[cardStyles.badge, { backgroundColor: levelColor(event.level) }]}>
            <Text style={cardStyles.badgeText}>{LEVEL_LABELS[event.level].toUpperCase()}</Text>
          </View>
        </View>
      </View>

      {/* Content — overlaps image */}
      <View style={cardStyles.content}>
        {/* Title + price */}
        <View style={cardStyles.titleRow}>
          <Text style={cardStyles.title} numberOfLines={2}>{event.title.toUpperCase()}</Text>
          <View style={cardStyles.priceBlock}>
            <Text style={[cardStyles.price, { color: isFull ? RED : accent }]}>
              {formatPrice(event.price)}
            </Text>
            <Text style={cardStyles.priceSub}>{formatPriceSub(event.price)}</Text>
          </View>
        </View>

        {/* Date */}
        <View style={cardStyles.infoRow}>
          <MaterialIcons name="calendar-today" size={14} color={ON_SURFACE_VAR} />
          <Text style={cardStyles.infoText}>{formatDate(event.startAt)}</Text>
        </View>

        {/* Location */}
        <View style={cardStyles.infoRow}>
          <MaterialIcons name="location-on" size={14} color={ON_SURFACE_VAR} />
          <Text style={cardStyles.infoText} numberOfLines={1}>{event.address}</Text>
        </View>

        {/* Capacity bar */}
        <View style={cardStyles.capacityRow}>
          <Text style={cardStyles.capacityLabel}>CAPACITÉ {event.capacity} PERS.</Text>
          <Text style={[cardStyles.capacityRight, { color: placesColor }]}>{placesLabel}</Text>
        </View>
        <View style={cardStyles.barBg}>
          <View style={[cardStyles.barFill, { width: `${fillPct}%`, backgroundColor: barColor }]} />
        </View>

        {/* CTA buttons */}
        <View style={cardStyles.actions}>
          <TouchableOpacity
            style={[cardStyles.cta, { backgroundColor: isFull ? 'transparent' : accent, borderColor: accent, borderWidth: isFull ? 1 : 0 }]}
            onPress={onPress}
            accessibilityRole="button"
            accessibilityLabel={isFull ? "Rejoindre la liste d'attente" : "Réserver cet événement"}
          >
            <Text style={[cardStyles.ctaText, { color: isFull ? accent : (accent === LIME ? '#000' : '#fff') }]}>
              {isFull ? 'LISTE D\'ATTENTE' : 'RÉSERVER'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity style={cardStyles.iconBtn} onPress={onPress} accessibilityRole="button" accessibilityLabel="Partager cet événement">
            <MaterialIcons name="share" size={20} color={ON_SURFACE} />
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const cardStyles = StyleSheet.create({
  root: {
    backgroundColor: SURFACE,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: STROKE,
    overflow: 'hidden',
  },
  imageWrap: { position: 'relative' },
  imageGradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 80,
    backgroundColor: 'rgba(32,31,31,0.95)',
  },
  badges: {
    position: 'absolute',
    top: 12,
    left: 12,
    gap: 6,
    flexDirection: 'column',
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 9999,
    alignSelf: 'flex-start',
  },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },

  content: {
    padding: 16,
    gap: 8,
    marginTop: -2,
  },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  title: {
    flex: 1,
    color: ON_SURFACE,
    fontSize: 18,
    fontWeight: '800',
    lineHeight: 24,
    letterSpacing: -0.3,
  },
  priceBlock: { alignItems: 'flex-end', minWidth: 70 },
  price: { fontSize: 20, fontWeight: '800', lineHeight: 24 },
  priceSub: { color: ON_SURFACE_VAR, fontSize: 9, fontWeight: '700', letterSpacing: 0.5 },

  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  infoText: { color: ON_SURFACE_VAR, fontSize: 12, flex: 1 },

  capacityRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 },
  capacityLabel: { color: ON_SURFACE_VAR, fontSize: 9, fontWeight: '700', letterSpacing: 0.5 },
  capacityRight: { fontSize: 9, fontWeight: '800', letterSpacing: 0.5 },
  barBg: { height: 3, backgroundColor: '#2a2a2a', borderRadius: 9999, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 9999 },

  actions: { flexDirection: 'row', gap: 10, marginTop: 8, alignItems: 'center' },
  cta: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaText: { fontSize: 12, fontWeight: '800', letterSpacing: 0.8 },
  iconBtn: {
    width: 48,
    height: 48,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: STROKE,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

const TABS: { label: string; value: EventCategory | null }[] = [
  { label: 'TOUS', value: null },
  { label: 'COMPÉTITIONS', value: 'OFFICIAL_COMPETITION' },
  { label: 'SOCIAL & LOISIR', value: 'SOCIAL_LEISURE' },
];

export default function EventsScreen() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<EventCategory | null>(null);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => setDebouncedSearch(searchInput), 400);
    return () => { if (searchTimer.current) clearTimeout(searchTimer.current); };
  }, [searchInput]);

  const feedFilters = useMemo(() => ({
    category: activeTab ?? undefined,
    search: debouncedSearch || undefined,
    sortBy: 'date' as const,
  }), [activeTab, debouncedSearch]);

  const { items, loading, refreshing, loadingMore, load, refresh, loadMore } = useEventsFeed(feedFilters);

  useEffect(() => { load(); }, [load]);

  const handlePress = useCallback((id: string) => {
    router.push(`/events/${id}` as any);
  }, [router]);

  return (
    <View style={styles.root}>
      <AppHeader />

      {/* Sub-tab bar (ÉVÉNEMENTS / LIGUES) */}
      <View style={styles.subTabBar}>
        <TouchableOpacity style={[styles.subTab, styles.subTabActive]}>
          <Text style={styles.subTabTextActive}>ÉVÉNEMENTS</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.subTab} onPress={() => router.push('/tournaments' as any)}>
          <Text style={styles.subTabText}>LIGUES</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={items}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refresh}
            tintColor={LIME}
            colors={[LIME]}
          />
        }
        onEndReached={loadMore}
        onEndReachedThreshold={0.3}
        ListHeaderComponent={
          <>
            {/* Search */}
            <View style={styles.searchWrap}>
              <MaterialIcons name="search" size={18} color={ON_SURFACE_VAR} style={styles.searchIcon} />
              <TextInput
                style={styles.searchInput}
                placeholder="Rechercher événements, lieux..."
                placeholderTextColor={ON_SURFACE_VAR}
                value={searchInput}
                onChangeText={setSearchInput}
                returnKeyType="search"
              />
              {searchInput.length > 0 && (
                <TouchableOpacity onPress={() => setSearchInput('')}>
                  <MaterialIcons name="clear" size={16} color={ON_SURFACE_VAR} />
                </TouchableOpacity>
              )}
            </View>

            {/* Category tabs */}
            <View style={styles.tabs}>
              {TABS.map(tab => {
                const isActive = activeTab === tab.value;
                return (
                  <TouchableOpacity
                    key={tab.label}
                    style={[styles.tab, isActive && styles.tabActive]}
                    onPress={() => setActiveTab(tab.value)}
                  >
                    <Text style={[styles.tabText, isActive && styles.tabTextActive]}>
                      {tab.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {loading && (
              <ActivityIndicator color={LIME} style={{ marginTop: 40 }} />
            )}
          </>
        }
        ListFooterComponent={
          loadingMore ? <ActivityIndicator color={LIME} style={{ marginVertical: 16 }} /> : null
        }
        ListEmptyComponent={
          !loading ? (
            <View style={styles.empty}>
              <MaterialIcons name="event-busy" size={48} color={STROKE} />
              <Text style={styles.emptyText}>Aucun événement trouvé</Text>
            </View>
          ) : null
        }
        renderItem={({ item }) => (
          <EventCard event={item} onPress={() => handlePress(item.id)} />
        )}
        ItemSeparatorComponent={() => <View style={{ height: 16 }} />}
      />

      {/* FAB */}
      <TouchableOpacity style={styles.fab} onPress={() => router.push('/tournaments/create' as any)}>
        <MaterialIcons name="add" size={28} color="#000" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: BG },

  subTabBar: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: STROKE,
    paddingHorizontal: 16,
  },
  subTab: { paddingVertical: 10, paddingHorizontal: 4, marginRight: 20 },
  subTabActive: { borderBottomWidth: 2, borderBottomColor: LIME },
  subTabTextActive: { color: LIME, fontSize: 11, fontWeight: '800', letterSpacing: 0.8 },
  subTabText: { color: ON_SURFACE_VAR, fontSize: 11, fontWeight: '700', letterSpacing: 0.8 },

  list: { padding: 16, paddingBottom: 100 },

  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: SURFACE,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: STROKE,
    paddingHorizontal: 12,
    paddingVertical: Platform.OS === 'ios' ? 12 : 0,
    marginBottom: 16,
  },
  searchIcon: { marginRight: 8 },
  searchInput: {
    flex: 1,
    color: ON_SURFACE,
    fontSize: 14,
    height: Platform.OS === 'android' ? 44 : undefined,
  },

  tabs: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 20,
  },
  tab: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: STROKE,
  },
  tabActive: { backgroundColor: LIME, borderColor: LIME },
  tabText: { color: ON_SURFACE_VAR, fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  tabTextActive: { color: '#000', fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },

  empty: { alignItems: 'center', gap: 12, paddingTop: 60 },
  emptyText: { color: ON_SURFACE_VAR, fontSize: 14 },

  fab: {
    position: 'absolute',
    bottom: 90,
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: LIME,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: LIME,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
  },
});
