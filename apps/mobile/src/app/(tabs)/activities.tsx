import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  RefreshControl, ActivityIndicator, Pressable, FlatList,
  TextInput, Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { AppHeader } from '../../components/AppHeader';
import { MapView, Marker, Callout } from '../../components/MapView';
import { api } from '../../lib/api';
import {
  type Event,
  type EventCategory,
  CATEGORY_LABELS,
  LEVEL_LABELS,
} from '../../types/events';
import { useEventsFeed } from '../../hooks/useEventsFeed';

const BG = '#031427';
const SURFACE = '#0b1c30';
const SURFACE_HIGH = '#1b2b3f';
const LIME = '#c3f400';
const ON_PRIMARY = '#1a2400';
const ON_SURFACE = '#d3e4fe';
const ON_VARIANT = '#8a95a8';
const STROKE = '#1b2b3f';
const RED = '#FF6B42';
const BLUE = '#0072EE';
const GREEN = '#297E2D';

// ─── Shared activity types ──────────────────────────────────────────────────

type ActivityStatus = 'OPEN' | 'FULL' | 'CANCELLED' | 'COMPLETED';
type ParticipantStatus = 'INVITED' | 'ACCEPTED' | 'DECLINED' | 'JOINED' | 'REMOVED';
interface BuddyUser { id: string; firstName: string | null; lastName: string | null }
interface Activity {
  id: string; title: string; activityType: string | null; customActivityLabel: string | null;
  startAt: string; endAt: string | null; address: string | null;
  latitude: number | null; longitude: number | null;
  maxParticipants: number | null; participantCount: number; status: ActivityStatus;
  visibility: 'PRIVATE' | 'FRIENDS' | 'PUBLIC';
  organizer: { id: string; firstName: string | null; lastName: string | null };
  buddyParticipants?: BuddyUser[];
}
interface Participant { id: string; status: ParticipantStatus; user: { id: string; firstName: string | null; lastName: string | null } }
interface ActivityDetail extends Activity { participants: Participant[] }

const TYPE_LABELS: Record<string, string> = {
  FOOTBALL: 'Football', PADEL: 'Padel', HIKING: 'Randonnée', FISHING: 'Pêche',
  RUNNING: 'Running', CYCLING: 'Vélo', TENNIS: 'Tennis', SWIMMING: 'Natation',
  BASKETBALL: 'Basketball', VOLLEYBALL: 'Volleyball', YOGA: 'Yoga', BOXING: 'Boxe',
  CROSSFIT: 'CrossFit', DANCE: 'Danse', PILATES: 'Pilates', MUSCULATION: 'Muscu',
  TRIATHLON: 'Triathlon', OTHER: 'Autre',
};
const TYPE_ICONS: Record<string, string> = {
  FOOTBALL: 'sports-soccer', PADEL: 'sports-tennis', HIKING: 'terrain', FISHING: 'water',
  RUNNING: 'directions-run', CYCLING: 'directions-bike', TENNIS: 'sports-tennis', SWIMMING: 'pool',
  BASKETBALL: 'sports-basketball', VOLLEYBALL: 'sports-volleyball', YOGA: 'self-improvement',
  BOXING: 'sports-mma', CROSSFIT: 'fitness-center', DANCE: 'music-note',
  PILATES: 'accessibility-new', MUSCULATION: 'fitness-center', TRIATHLON: 'pool', OTHER: 'sports',
};

function formatDate(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString('fr-MA', { weekday: 'short', day: 'numeric', month: 'short' })
    + ' · ' + d.toLocaleTimeString('fr-MA', { hour: '2-digit', minute: '2-digit' });
}

// ─── Buddy Activity Card ─────────────────────────────────────────────────────

function ActivityCard({ activity, onPress, myStatus }: {
  activity: Activity; onPress: () => void; myStatus?: ParticipantStatus | null;
}) {
  const label = activity.activityType
    ? (TYPE_LABELS[activity.activityType] ?? activity.activityType)
    : activity.customActivityLabel ?? 'Activité';
  const icon = activity.activityType ? (TYPE_ICONS[activity.activityType] ?? 'sports') : 'sports';
  const isFull = activity.status === 'FULL';
  const buddies = activity.buddyParticipants ?? [];

  return (
    <TouchableOpacity style={s.card} onPress={onPress} activeOpacity={0.8}>
      <View style={s.cardHeader}>
        <View style={s.cardIconWrap}>
          <MaterialIcons name={icon as any} size={20} color={LIME} />
        </View>
        <View style={s.cardMeta}>
          <Text style={s.cardLabel}>{label.toUpperCase()}</Text>
          {myStatus === 'INVITED' && (
            <View style={s.badge}><Text style={s.badgeText}>INVITÉ</Text></View>
          )}
          {isFull && (
            <View style={[s.badge, { backgroundColor: '#3a1f1f' }]}>
              <Text style={[s.badgeText, { color: '#ff7070' }]}>COMPLET</Text>
            </View>
          )}
          {buddies.length > 0 && (
            <View style={[s.badge, { backgroundColor: '#0a2a1a', borderColor: '#2a8a5a' }]}>
              <MaterialIcons name="people" size={10} color="#22c55e" />
              <Text style={[s.badgeText, { color: '#22c55e' }]}>
                {buddies.length === 1 ? (buddies[0].firstName ?? 'Buddy') : `${buddies.length} buddies`}
              </Text>
            </View>
          )}
        </View>
      </View>
      <Text style={s.cardTitle} numberOfLines={2}>{activity.title}</Text>
      <Text style={s.cardDate}>{formatDate(activity.startAt)}</Text>
      {activity.address && (
        <View style={s.cardRow}>
          <MaterialIcons name="place" size={13} color={ON_VARIANT} />
          <Text style={s.cardAddress} numberOfLines={1}>{activity.address}</Text>
        </View>
      )}
      <View style={s.cardFooter}>
        <View style={s.cardRow}>
          <MaterialIcons name="people" size={13} color={ON_VARIANT} />
          <Text style={s.cardCount}>
            {activity.participantCount}
            {activity.maxParticipants ? `/${activity.maxParticipants}` : ''} participants
          </Text>
        </View>
        <View style={[s.visBadge, activity.visibility === 'PUBLIC' && s.visBadgePublic]}>
          <Text style={s.visText}>
            {activity.visibility === 'PRIVATE' ? 'PRIVÉ' : activity.visibility === 'FRIENDS' ? 'AMIS' : 'PUBLIC'}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

// ─── Event helpers ───────────────────────────────────────────────────────────

function categoryAccent(cat: EventCategory) {
  return cat === 'OFFICIAL_COMPETITION' ? LIME : BLUE;
}
function levelColor(level: string) {
  if (level === 'EXPERT') return RED;
  if (level === 'INTERMEDIATE') return '#4a8eff';
  return GREEN;
}
function formatEventPrice(price: number) {
  if (price === 0) return 'GRATUIT';
  return `${(price / 100).toFixed(0)} MAD`;
}
function formatEventDate(iso: string) {
  return new Date(iso).toLocaleDateString('fr-FR', {
    weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
  }).toUpperCase();
}

function EventCard({ event, onPress }: { event: Event; onPress: () => void }) {
  const isFull = event.placesLeft === 0 || event.status === 'FULL';
  const accent = categoryAccent(event.category);
  const fillPct = event.capacity > 0
    ? Math.round(((event.capacity - event.placesLeft) / event.capacity) * 100) : 0;
  const barColor = isFull ? RED : fillPct >= 90 ? RED : accent;
  const placesLabel = isFull ? 'COMPLET'
    : event.placesLeft <= 5 ? `${event.placesLeft} PLACE${event.placesLeft > 1 ? 'S' : ''} RESTANTE${event.placesLeft > 1 ? 'S' : ''}`
    : `${event.placesLeft} / ${event.capacity}`;
  const placesColor = isFull ? RED : event.placesLeft <= 5 ? RED : accent;

  return (
    <TouchableOpacity style={eCard.root} onPress={onPress} activeOpacity={0.9}>
      <View style={eCard.imageWrap}>
        <View style={[eCard.imageBg, { backgroundColor: event.category === 'OFFICIAL_COMPETITION' ? '#1a2600' : '#001a3a' }]}>
          <MaterialIcons name="event" size={36} color="#333" />
        </View>
        <View style={eCard.imageGradient} />
        <View style={eCard.badges}>
          <View style={[eCard.badge, { backgroundColor: accent }]}>
            <Text style={[eCard.badgeText, { color: accent === LIME ? '#000' : '#fff' }]}>
              {CATEGORY_LABELS[event.category].toUpperCase()}
            </Text>
          </View>
          <View style={[eCard.badge, { backgroundColor: levelColor(event.level) }]}>
            <Text style={eCard.badgeText}>{LEVEL_LABELS[event.level].toUpperCase()}</Text>
          </View>
        </View>
      </View>
      <View style={eCard.content}>
        <View style={eCard.titleRow}>
          <Text style={eCard.title} numberOfLines={2}>{event.title.toUpperCase()}</Text>
          <View style={eCard.priceBlock}>
            <Text style={[eCard.price, { color: isFull ? RED : accent }]}>{formatEventPrice(event.price)}</Text>
            <Text style={eCard.priceSub}>{event.price === 0 ? 'MEMBRE' : '/ PERS.'}</Text>
          </View>
        </View>
        <View style={eCard.infoRow}>
          <MaterialIcons name="calendar-today" size={14} color={ON_VARIANT} />
          <Text style={eCard.infoText}>{formatEventDate(event.startAt)}</Text>
        </View>
        <View style={eCard.infoRow}>
          <MaterialIcons name="location-on" size={14} color={ON_VARIANT} />
          <Text style={eCard.infoText} numberOfLines={1}>{event.address}</Text>
        </View>
        <View style={eCard.capacityRow}>
          <Text style={eCard.capacityLabel}>CAPACITÉ {event.capacity} PERS.</Text>
          <Text style={[eCard.capacityRight, { color: placesColor }]}>{placesLabel}</Text>
        </View>
        <View style={eCard.barBg}>
          <View style={[eCard.barFill, { width: `${fillPct}%`, backgroundColor: barColor }]} />
        </View>
        <View style={eCard.actions}>
          <TouchableOpacity
            style={[eCard.cta, { backgroundColor: isFull ? 'transparent' : accent, borderColor: accent, borderWidth: isFull ? 1 : 0 }]}
            onPress={onPress}
          >
            <Text style={[eCard.ctaText, { color: isFull ? accent : (accent === LIME ? '#000' : '#fff') }]}>
              {isFull ? "LISTE D'ATTENTE" : 'RÉSERVER'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity style={eCard.iconBtn} onPress={onPress}>
            <MaterialIcons name="share" size={20} color={ON_SURFACE} />
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const eCard = StyleSheet.create({
  root: { backgroundColor: SURFACE, borderRadius: 12, borderWidth: 1, borderColor: STROKE, overflow: 'hidden' },
  imageWrap: { position: 'relative' },
  imageBg: { width: '100%', height: 160, alignItems: 'center', justifyContent: 'center' },
  imageGradient: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 80, backgroundColor: 'rgba(11,28,48,0.95)' },
  badges: { position: 'absolute', top: 12, left: 12, gap: 6, flexDirection: 'column' },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 9999, alignSelf: 'flex-start' },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  content: { padding: 16, gap: 8 },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  title: { flex: 1, color: ON_SURFACE, fontSize: 16, fontWeight: '800', lineHeight: 22, letterSpacing: -0.3 },
  priceBlock: { alignItems: 'flex-end', minWidth: 70 },
  price: { fontSize: 18, fontWeight: '800', lineHeight: 22 },
  priceSub: { color: ON_VARIANT, fontSize: 9, fontWeight: '700', letterSpacing: 0.5 },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  infoText: { color: ON_VARIANT, fontSize: 12, flex: 1 },
  capacityRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 },
  capacityLabel: { color: ON_VARIANT, fontSize: 9, fontWeight: '700', letterSpacing: 0.5 },
  capacityRight: { fontSize: 9, fontWeight: '800', letterSpacing: 0.5 },
  barBg: { height: 3, backgroundColor: SURFACE_HIGH, borderRadius: 9999, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 9999 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 8, alignItems: 'center' },
  cta: { flex: 1, paddingVertical: 12, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  ctaText: { fontSize: 12, fontWeight: '800', letterSpacing: 0.8 },
  iconBtn: { width: 44, height: 44, borderRadius: 8, borderWidth: 1, borderColor: STROKE, alignItems: 'center', justifyContent: 'center' },
});

// ─── Tournament types ─────────────────────────────────────────────────────────

type TournamentStatus = 'DRAFT' | 'OPEN' | 'ONGOING' | 'COMPLETED' | 'CANCELLED';
type TournamentSport = 'PADEL' | 'TENNIS' | 'BADMINTON' | 'SQUASH' | 'TABLE_TENNIS' | 'FOOTBALL' | 'BASKETBALL' | 'VOLLEYBALL';
type TournamentFormat = 'ROUND_ROBIN' | 'SINGLE_ELIMINATION' | 'GROUPS_THEN_FINAL';
interface Tournament {
  id: string; name: string; sport: TournamentSport; format: TournamentFormat;
  status: TournamentStatus; startAt: string; endAt: string; address?: string;
  price: number; maxParticipants: number; placesLeft: number;
  creator: { id: string; firstName: string | null; lastName: string | null };
}

const SPORT_LABELS: Record<TournamentSport, string> = {
  PADEL: 'Padel', TENNIS: 'Tennis', BADMINTON: 'Badminton', SQUASH: 'Squash',
  TABLE_TENNIS: 'Tennis de table', FOOTBALL: 'Football', BASKETBALL: 'Basketball', VOLLEYBALL: 'Volleyball',
};
const FORMAT_LABELS: Record<TournamentFormat, string> = {
  ROUND_ROBIN: 'Round Robin', SINGLE_ELIMINATION: 'Élimination directe', GROUPS_THEN_FINAL: 'Groupes + Finale',
};
const STATUS_COLORS: Record<TournamentStatus, string> = {
  DRAFT: '#666', OPEN: '#297E2D', ONGOING: '#0072EE', COMPLETED: '#444', CANCELLED: '#93000a',
};
const STATUS_LABELS: Record<TournamentStatus, string> = {
  DRAFT: 'Brouillon', OPEN: 'Inscriptions ouvertes', ONGOING: 'En cours', COMPLETED: 'Terminé', CANCELLED: 'Annulé',
};

function formatTournamentDate(iso: string) {
  return new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
}
function formatTournamentPrice(price: number) {
  if (price === 0) return 'Gratuit';
  return `${(price / 100).toFixed(0)} MAD`;
}

function TournamentCard({ tournament, onPress }: { tournament: Tournament; onPress: () => void }) {
  return (
    <TouchableOpacity style={tCard.root} onPress={onPress} activeOpacity={0.85}>
      <View style={tCard.header}>
        <View style={[tCard.sportBadge, { backgroundColor: BLUE }]}>
          <Text style={tCard.sportText}>{SPORT_LABELS[tournament.sport].toUpperCase()}</Text>
        </View>
        <View style={[tCard.statusBadge, { backgroundColor: STATUS_COLORS[tournament.status] }]}>
          <Text style={tCard.statusText}>{STATUS_LABELS[tournament.status].toUpperCase()}</Text>
        </View>
      </View>
      <Text style={tCard.name} numberOfLines={2}>{tournament.name}</Text>
      <Text style={tCard.format}>{FORMAT_LABELS[tournament.format]}</Text>
      <View style={tCard.metaRow}>
        <MaterialIcons name="calendar-today" size={12} color={ON_VARIANT} />
        <Text style={tCard.metaText}>{formatTournamentDate(tournament.startAt)}</Text>
      </View>
      {tournament.address && (
        <View style={tCard.metaRow}>
          <MaterialIcons name="location-on" size={12} color={ON_VARIANT} />
          <Text style={tCard.metaText} numberOfLines={1}>{tournament.address}</Text>
        </View>
      )}
      <View style={tCard.footer}>
        <Text style={[tCard.price, tournament.price === 0 && { color: '#297E2D' }]}>
          {formatTournamentPrice(tournament.price)}
        </Text>
        <View style={tCard.placesChip}>
          <Text style={tCard.placesText}>{tournament.placesLeft} / {tournament.maxParticipants} PLACES</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const tCard = StyleSheet.create({
  root: { backgroundColor: SURFACE, borderRadius: 16, padding: 16, gap: 8, borderWidth: 1, borderColor: STROKE },
  header: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  sportBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4 },
  sportText: { color: '#fff', fontSize: 10, fontWeight: '800' },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4 },
  statusText: { color: '#fff', fontSize: 10, fontWeight: '800' },
  name: { color: ON_SURFACE, fontSize: 16, fontWeight: '700', fontFamily: 'Montserrat' },
  format: { color: ON_VARIANT, fontSize: 13, fontFamily: 'Inter' },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { color: ON_VARIANT, fontSize: 12, fontFamily: 'Inter' },
  footer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 },
  price: { color: ON_SURFACE, fontSize: 14, fontWeight: '600', fontFamily: 'Montserrat' },
  placesChip: { backgroundColor: SURFACE_HIGH, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4 },
  placesText: { color: ON_VARIANT, fontSize: 10, fontWeight: '700', fontFamily: 'JetBrains Mono' },
});

// ─── Event filter tabs ────────────────────────────────────────────────────────

const EVENT_CATEGORY_TABS: { label: string; value: EventCategory | null }[] = [
  { label: 'TOUS', value: null },
  { label: 'COMPÉTITIONS', value: 'OFFICIAL_COMPETITION' },
  { label: 'SOCIAL', value: 'SOCIAL_LEISURE' },
];

const SPORT_FILTERS: Array<{ value: TournamentSport | null; label: string }> = [
  { value: null, label: 'TOUS' },
  { value: 'PADEL', label: 'PADEL' },
  { value: 'TENNIS', label: 'TENNIS' },
  { value: 'FOOTBALL', label: 'FOOTBALL' },
  { value: 'BASKETBALL', label: 'BASKET' },
  { value: 'VOLLEYBALL', label: 'VOLLEY' },
];

const RADIUS_KM = 25;

// ─── Main Screen ──────────────────────────────────────────────────────────────

type MainTab = 'activities' | 'events' | 'leagues';

export default function ActivitiesScreen() {
  const router = useRouter();
  const [mainTab, setMainTab] = useState<MainTab>('activities');

  // ── Buddy activities state ──
  const [actTab, setActTab] = useState<'mine' | 'discover'>('mine');
  const [discoverView, setDiscoverView] = useState<'list' | 'map'>('list');
  const [mine, setMine] = useState<ActivityDetail[]>([]);
  const [discover, setDiscover] = useState<Activity[]>([]);
  const [actLoading, setActLoading] = useState(true);
  const [actRefreshing, setActRefreshing] = useState(false);
  const [userLocation, setUserLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [geoEnabled, setGeoEnabled] = useState(false);
  const locationRequested = useRef(false);

  // ── Events state ──
  const [eventCategory, setEventCategory] = useState<EventCategory | null>(null);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => setDebouncedSearch(searchInput), 400);
    return () => { if (searchTimer.current) clearTimeout(searchTimer.current); };
  }, [searchInput]);

  const eventFilters = useMemo(() => ({
    category: eventCategory ?? undefined,
    search: debouncedSearch || undefined,
    sortBy: 'date' as const,
  }), [eventCategory, debouncedSearch]);

  const { items: events, loading: evLoading, refreshing: evRefreshing, loadingMore: evLoadingMore, load: loadEvents, refresh: refreshEvents, loadMore: loadMoreEvents } = useEventsFeed(eventFilters);

  useEffect(() => { if (mainTab === 'events') loadEvents(); }, [mainTab, loadEvents]);

  // ── Tournaments state ──
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [leagueLoading, setLeagueLoading] = useState(false);
  const [leagueRefreshing, setLeagueRefreshing] = useState(false);
  const [selectedSport, setSelectedSport] = useState<TournamentSport | null>(null);

  const loadTournaments = useCallback(async (sport: TournamentSport | null = selectedSport) => {
    setLeagueLoading(true);
    try {
      const params = new URLSearchParams({ status: 'OPEN' });
      if (sport) params.set('sport', sport);
      const data = (await api.get(`/tournaments?${params.toString()}`)) as { items: Tournament[] };
      setTournaments(data.items);
    } catch {
      setTournaments([]);
    } finally {
      setLeagueLoading(false);
      setLeagueRefreshing(false);
    }
  }, [selectedSport]);

  useEffect(() => { if (mainTab === 'leagues') loadTournaments(); }, [mainTab, loadTournaments]);

  // ── Buddy activities logic ──
  const requestLocation = useCallback(async () => {
    if (locationRequested.current) return;
    locationRequested.current = true;
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        setUserLocation({ latitude: loc.coords.latitude, longitude: loc.coords.longitude });
        setGeoEnabled(true);
      }
    } catch { /* location not critical */ }
  }, []);

  const loadMine = useCallback(async () => {
    try {
      const res = await api.get('/activities/mine') as { activities: ActivityDetail[] };
      setMine(res.activities);
    } catch { setMine([]); }
  }, []);

  const loadDiscover = useCallback(async () => {
    try {
      let url = '/activities?limit=50&status=OPEN';
      if (geoEnabled && userLocation) {
        url += `&lat=${userLocation.latitude}&lng=${userLocation.longitude}&radiusKm=${RADIUS_KM}`;
      }
      const res = await api.get(url) as { activities: Activity[] };
      setDiscover(res.activities);
    } catch { setDiscover([]); }
  }, [geoEnabled, userLocation]);

  const loadActivities = useCallback(async () => {
    setActLoading(true);
    await Promise.all([loadMine(), loadDiscover()]);
    setActLoading(false);
    setActRefreshing(false);
  }, [loadMine, loadDiscover]);

  useEffect(() => { loadActivities(); }, [loadActivities]);
  useEffect(() => { if (actTab === 'discover') requestLocation(); }, [actTab, requestLocation]);

  const invitations = mine.filter(a => a.participants?.some(p => p.status === 'INVITED'));
  const upcoming = mine.filter(a =>
    a.participants?.some(p => p.status === 'ACCEPTED' || p.status === 'JOINED') &&
    a.status !== 'CANCELLED' && a.status !== 'COMPLETED'
  );
  function getMyStatus(a: ActivityDetail): ParticipantStatus | null {
    return a.participants?.[0]?.status ?? null;
  }
  const mappableActivities = discover.filter(a => a.latitude !== null && a.longitude !== null);
  const mapRegion = userLocation
    ? { latitude: userLocation.latitude, longitude: userLocation.longitude, latitudeDelta: 0.35, longitudeDelta: 0.35 }
    : mappableActivities.length > 0
    ? { latitude: mappableActivities[0].latitude!, longitude: mappableActivities[0].longitude!, latitudeDelta: 0.35, longitudeDelta: 0.35 }
    : undefined;

  // ─── Render ──────────────────────────────────────────────────────────────────

  return (
    <View style={s.screen}>
      <AppHeader title="Activités" rightIcon="people-alt" onSearch={() => router.push('/buddy-connections' as never)} />

      {/* Main 3-way segment */}
      <View style={s.segmentBar}>
        {([
          { key: 'activities', label: 'ACTIVITÉS', icon: 'sports' },
          { key: 'events', label: 'ÉVÉNEMENTS', icon: 'event' },
          { key: 'leagues', label: 'LIGUES', icon: 'emoji-events' },
        ] as { key: MainTab; label: string; icon: any }[]).map(tab => (
          <TouchableOpacity
            key={tab.key}
            style={[s.segmentItem, mainTab === tab.key && s.segmentItemActive]}
            onPress={() => setMainTab(tab.key)}
          >
            <MaterialIcons name={tab.icon} size={14} color={mainTab === tab.key ? LIME : ON_VARIANT} />
            <Text style={[s.segmentLabel, mainTab === tab.key && s.segmentLabelActive]}>{tab.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* ── ACTIVITÉS tab ── */}
      {mainTab === 'activities' && (
        <>
          <View style={s.tabRow}>
            <TouchableOpacity style={[s.tabBtn, actTab === 'mine' && s.tabBtnActive]} onPress={() => setActTab('mine')}>
              <Text style={[s.tabBtnText, actTab === 'mine' && s.tabBtnTextActive]}>
                Mes activités{invitations.length > 0 ? ` (${invitations.length})` : ''}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity style={[s.tabBtn, actTab === 'discover' && s.tabBtnActive]} onPress={() => setActTab('discover')}>
              <Text style={[s.tabBtnText, actTab === 'discover' && s.tabBtnTextActive]}>Découvrir</Text>
            </TouchableOpacity>
          </View>

          {actTab === 'discover' && (
            <View style={s.discoverControls}>
              <View style={s.geoRow}>
                {geoEnabled ? (
                  <View style={s.geoTag}>
                    <MaterialIcons name="my-location" size={13} color={LIME} />
                    <Text style={s.geoTagText}>Dans {RADIUS_KM} km</Text>
                  </View>
                ) : (
                  <TouchableOpacity style={s.geoTag} onPress={requestLocation}>
                    <MaterialIcons name="location-searching" size={13} color={ON_VARIANT} />
                    <Text style={[s.geoTagText, { color: ON_VARIANT }]}>Activer la géolocalisation</Text>
                  </TouchableOpacity>
                )}
                <View style={s.viewToggle}>
                  <TouchableOpacity
                    style={[s.viewToggleBtn, discoverView === 'list' && s.viewToggleBtnActive]}
                    onPress={() => setDiscoverView('list')}
                  >
                    <MaterialIcons name="list" size={16} color={discoverView === 'list' ? ON_PRIMARY : ON_VARIANT} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[s.viewToggleBtn, discoverView === 'map' && s.viewToggleBtnActive]}
                    onPress={() => setDiscoverView('map')}
                  >
                    <MaterialIcons name="map" size={16} color={discoverView === 'map' ? ON_PRIMARY : ON_VARIANT} />
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          )}

          {actTab === 'discover' && discoverView === 'map' ? (
            <View style={s.mapContainer}>
              {actLoading ? (
                <ActivityIndicator color={LIME} style={{ marginTop: 40 }} />
              ) : mapRegion ? (
                <MapView style={s.map} initialRegion={mapRegion} showsUserLocation={geoEnabled}>
                  {mappableActivities.map(a => {
                    const icon = a.activityType ? (TYPE_ICONS[a.activityType] ?? 'sports') : 'sports';
                    return (
                      <Marker
                        key={a.id}
                        coordinate={{ latitude: a.latitude!, longitude: a.longitude! }}
                        title={a.title}
                        description={formatDate(a.startAt)}
                        onCalloutPress={() => router.push(`/activities/${a.id}` as never)}
                      >
                        <View style={s.mapPin}>
                          <MaterialIcons name={icon as any} size={18} color={LIME} />
                        </View>
                        <Callout tooltip={false} />
                      </Marker>
                    );
                  })}
                </MapView>
              ) : (
                <View style={s.empty}>
                  <MaterialIcons name="map" size={40} color={ON_VARIANT} />
                  <Text style={s.emptyText}>Aucune activité géolocalisée</Text>
                </View>
              )}
            </View>
          ) : (
            <ScrollView
              style={s.scroll}
              contentContainerStyle={s.content}
              refreshControl={
                <RefreshControl
                  refreshing={actRefreshing}
                  onRefresh={() => { setActRefreshing(true); loadActivities(); }}
                  tintColor={LIME}
                />
              }
              showsVerticalScrollIndicator={false}
            >
              {actLoading ? (
                <ActivityIndicator color={LIME} style={{ marginTop: 40 }} />
              ) : actTab === 'mine' ? (
                <>
                  {invitations.length > 0 && (
                    <View style={s.section}>
                      <Text style={s.sectionSub}>EN ATTENTE</Text>
                      <Text style={s.sectionTitle}>Invitations</Text>
                      {invitations.map(a => (
                        <ActivityCard key={a.id} activity={a} myStatus="INVITED" onPress={() => router.push(`/activities/${a.id}` as never)} />
                      ))}
                    </View>
                  )}
                  <View style={s.section}>
                    <Text style={s.sectionSub}>À VENIR</Text>
                    <Text style={s.sectionTitle}>Mes activités</Text>
                    {upcoming.length === 0 ? (
                      <View style={s.empty}>
                        <MaterialIcons name="sports" size={40} color={ON_VARIANT} />
                        <Text style={s.emptyText}>Aucune activité à venir</Text>
                        <Text style={s.emptySubText}>Organise ou rejoins une activité !</Text>
                      </View>
                    ) : (
                      upcoming.map(a => (
                        <ActivityCard key={a.id} activity={a} myStatus={getMyStatus(a)} onPress={() => router.push(`/activities/${a.id}` as never)} />
                      ))
                    )}
                  </View>
                </>
              ) : (
                <View style={s.section}>
                  <Text style={s.sectionSub}>{geoEnabled ? `AUTOUR DE TOI (${RADIUS_KM} KM)` : 'ACTIVITÉS PUBLIQUES'}</Text>
                  <Text style={s.sectionTitle}>Découvrir</Text>
                  {discover.length === 0 ? (
                    <View style={s.empty}>
                      <MaterialIcons name="explore" size={40} color={ON_VARIANT} />
                      <Text style={s.emptyText}>Aucune activité</Text>
                      <Text style={s.emptySubText}>{geoEnabled ? 'Aucune activité dans ton secteur' : 'Sois le premier à organiser !'}</Text>
                    </View>
                  ) : (
                    discover.map(a => (
                      <ActivityCard key={a.id} activity={a} onPress={() => router.push(`/activities/${a.id}` as never)} />
                    ))
                  )}
                </View>
              )}
            </ScrollView>
          )}

          <Pressable style={s.fab} onPress={() => router.push('/activities/create' as never)}>
            <MaterialIcons name="add" size={28} color={ON_PRIMARY} />
          </Pressable>
        </>
      )}

      {/* ── ÉVÉNEMENTS tab ── */}
      {mainTab === 'events' && (
        <FlatList
          data={events}
          keyExtractor={item => item.id}
          contentContainerStyle={s.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={evRefreshing} onRefresh={refreshEvents} tintColor={LIME} colors={[LIME]} />}
          onEndReached={loadMoreEvents}
          onEndReachedThreshold={0.3}
          ListHeaderComponent={
            <>
              <View style={s.searchWrap}>
                <MaterialIcons name="search" size={18} color={ON_VARIANT} style={{ marginRight: 8 }} />
                <TextInput
                  style={s.searchInput}
                  placeholder="Rechercher événements, lieux..."
                  placeholderTextColor={ON_VARIANT}
                  value={searchInput}
                  onChangeText={setSearchInput}
                  returnKeyType="search"
                />
                {searchInput.length > 0 && (
                  <TouchableOpacity onPress={() => setSearchInput('')}>
                    <MaterialIcons name="clear" size={16} color={ON_VARIANT} />
                  </TouchableOpacity>
                )}
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.filterScroll} contentContainerStyle={s.filterScrollContent}>
                {EVENT_CATEGORY_TABS.map(tab => (
                  <TouchableOpacity
                    key={tab.label}
                    style={[s.filterChip, eventCategory === tab.value && s.filterChipActive]}
                    onPress={() => setEventCategory(tab.value)}
                  >
                    <Text style={[s.filterChipText, eventCategory === tab.value && { color: '#000' }]}>{tab.label}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
              {evLoading && <ActivityIndicator color={LIME} style={{ marginTop: 32 }} />}
            </>
          }
          ListFooterComponent={evLoadingMore ? <ActivityIndicator color={LIME} style={{ marginVertical: 16 }} /> : null}
          ListEmptyComponent={!evLoading ? (
            <View style={s.empty}>
              <MaterialIcons name="event-busy" size={48} color={ON_VARIANT} />
              <Text style={s.emptyText}>Aucun événement trouvé</Text>
            </View>
          ) : null}
          renderItem={({ item }) => (
            <EventCard event={item} onPress={() => router.push(`/events/${item.id}` as any)} />
          )}
          ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
        />
      )}

      {/* ── LIGUES tab ── */}
      {mainTab === 'leagues' && (
        <>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={s.filterScrollContent}
            style={s.filterScroll}
          >
            {SPORT_FILTERS.map(f => (
              <TouchableOpacity
                key={f.label}
                style={[s.filterChip, selectedSport === f.value && s.filterChipActive]}
                onPress={() => {
                  setSelectedSport(f.value);
                  loadTournaments(f.value);
                }}
              >
                <Text style={[s.filterChipText, selectedSport === f.value && { color: '#000' }]}>{f.label}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <FlatList
            data={tournaments}
            keyExtractor={t => t.id}
            contentContainerStyle={s.listContent}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={leagueRefreshing}
                onRefresh={() => { setLeagueRefreshing(true); loadTournaments(); }}
                tintColor={LIME}
                colors={[LIME]}
              />
            }
            ListHeaderComponent={leagueLoading && !leagueRefreshing ? (
              <ActivityIndicator color={LIME} style={{ marginTop: 32 }} />
            ) : null}
            ListEmptyComponent={!leagueLoading ? (
              <View style={s.empty}>
                <MaterialIcons name="emoji-events" size={48} color={ON_VARIANT} />
                <Text style={s.emptyText}>Aucun tournoi disponible</Text>
                <Text style={s.emptySubText}>Crée le premier tournoi !</Text>
              </View>
            ) : null}
            renderItem={({ item }) => (
              <TournamentCard tournament={item} onPress={() => router.push(`/tournaments/${item.id}` as never)} />
            )}
            ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
          />

          <Pressable style={s.fab} onPress={() => router.push('/tournaments/create' as never)}>
            <MaterialIcons name="add" size={28} color={ON_PRIMARY} />
          </Pressable>
        </>
      )}
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: BG },

  segmentBar: {
    flexDirection: 'row',
    backgroundColor: SURFACE,
    marginHorizontal: 16,
    marginVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: STROKE,
    padding: 3,
  },
  segmentItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 9,
    borderRadius: 9,
  },
  segmentItemActive: { backgroundColor: SURFACE_HIGH },
  segmentLabel: { fontFamily: 'JetBrains Mono', fontSize: 9, fontWeight: '700', color: ON_VARIANT, letterSpacing: 0.8 },
  segmentLabelActive: { color: LIME },

  tabRow: { flexDirection: 'row', paddingHorizontal: 16, paddingBottom: 12, gap: 8 },
  tabBtn: {
    flex: 1, paddingVertical: 10, borderRadius: 10,
    backgroundColor: SURFACE, alignItems: 'center',
    borderWidth: 1, borderColor: SURFACE_HIGH,
  },
  tabBtnActive: { backgroundColor: '#1a2400', borderColor: LIME },
  tabBtnText: { fontFamily: 'Montserrat', fontSize: 13, fontWeight: '600', color: ON_VARIANT },
  tabBtnTextActive: { color: LIME },

  discoverControls: { paddingHorizontal: 16, paddingBottom: 8 },
  geoRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  geoTag: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: '#1a2400', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6,
    borderWidth: 1, borderColor: LIME,
  },
  geoTagText: { fontFamily: 'JetBrains Mono', fontSize: 11, fontWeight: '600', color: LIME },
  viewToggle: { flexDirection: 'row', backgroundColor: SURFACE, borderRadius: 8, borderWidth: 1, borderColor: STROKE },
  viewToggleBtn: { padding: 8, borderRadius: 7 },
  viewToggleBtnActive: { backgroundColor: LIME },

  mapContainer: { flex: 1 },
  map: { flex: 1 },
  mapPin: {
    backgroundColor: SURFACE, borderRadius: 20, padding: 8,
    borderWidth: 2, borderColor: LIME, alignItems: 'center', justifyContent: 'center',
  },

  scroll: { flex: 1 },
  content: { padding: 16, gap: 24, paddingBottom: 100 },
  section: { gap: 12 },
  sectionSub: { fontFamily: 'JetBrains Mono', fontSize: 10, fontWeight: '600', color: LIME, letterSpacing: 1.5 },
  sectionTitle: { fontFamily: 'Montserrat', fontSize: 18, fontWeight: '700', color: ON_SURFACE },

  listContent: { padding: 16, paddingBottom: 100, gap: 0 },

  searchWrap: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: SURFACE, borderRadius: 12, borderWidth: 1, borderColor: STROKE,
    paddingHorizontal: 12, paddingVertical: Platform.OS === 'ios' ? 12 : 0, marginBottom: 12,
  },
  searchInput: { flex: 1, color: ON_SURFACE, fontSize: 14, height: Platform.OS === 'android' ? 44 : undefined },

  filterScroll: { marginBottom: 12 },
  filterScrollContent: {
    paddingHorizontal: 16,
    gap: 8,
    alignItems: 'center',
  },
  filterChip: {
    paddingHorizontal: 14, paddingVertical: 7,
    borderRadius: 9999, borderWidth: 1, borderColor: SURFACE_HIGH,
    backgroundColor: SURFACE,
  },
  filterChipActive: { backgroundColor: LIME, borderColor: LIME },
  filterChipText: { color: ON_VARIANT, fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },

  card: {
    backgroundColor: SURFACE, borderRadius: 16, padding: 16, gap: 8,
    borderWidth: 1, borderColor: STROKE,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  cardIconWrap: { width: 36, height: 36, borderRadius: 10, backgroundColor: '#1a2400', alignItems: 'center', justifyContent: 'center' },
  cardMeta: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  cardLabel: { fontFamily: 'JetBrains Mono', fontSize: 10, fontWeight: '600', color: LIME, letterSpacing: 1 },
  badge: {
    flexDirection: 'row', alignItems: 'center', gap: 3,
    backgroundColor: '#1a2400', borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2,
    borderWidth: 1, borderColor: LIME,
  },
  badgeText: { fontFamily: 'JetBrains Mono', fontSize: 9, fontWeight: '700', color: LIME, letterSpacing: 0.5 },
  cardTitle: { fontFamily: 'Montserrat', fontSize: 16, fontWeight: '700', color: ON_SURFACE },
  cardDate: { fontFamily: 'Inter', fontSize: 13, color: ON_VARIANT },
  cardRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  cardAddress: { fontFamily: 'Inter', fontSize: 12, color: ON_VARIANT, flex: 1 },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardCount: { fontFamily: 'Inter', fontSize: 12, color: ON_VARIANT },
  visBadge: { backgroundColor: SURFACE_HIGH, borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 },
  visBadgePublic: { backgroundColor: '#0a2a1a', borderWidth: 1, borderColor: '#2a8a5a' },
  visText: { fontFamily: 'JetBrains Mono', fontSize: 9, fontWeight: '600', color: ON_VARIANT, letterSpacing: 0.5 },

  empty: { alignItems: 'center', paddingVertical: 48, gap: 10 },
  emptyText: { fontFamily: 'Montserrat', fontSize: 16, fontWeight: '600', color: ON_SURFACE },
  emptySubText: { fontFamily: 'Inter', fontSize: 14, color: ON_VARIANT },

  fab: {
    position: 'absolute', bottom: 24, right: 24,
    backgroundColor: LIME, width: 56, height: 56,
    borderRadius: 28, alignItems: 'center', justifyContent: 'center',
    shadowColor: LIME, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.4, shadowRadius: 12,
    elevation: 8,
  },
});
