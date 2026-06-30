import { useState, useEffect, useCallback, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  RefreshControl, ActivityIndicator, Pressable,
} from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { AppHeader } from '../../components/AppHeader';
import { MapView, Marker, Callout } from '../../components/MapView';
import { api } from '../../lib/api';

const BG = '#031427';
const SURFACE = '#0b1c30';
const SURFACE_HIGH = '#1b2b3f';
const LIME = '#c3f400';
const ON_PRIMARY = '#1a2400';
const ON_SURFACE = '#d3e4fe';
const ON_VARIANT = '#8a95a8';

type ActivityStatus = 'OPEN' | 'FULL' | 'CANCELLED' | 'COMPLETED';
type ParticipantStatus = 'INVITED' | 'ACCEPTED' | 'DECLINED' | 'JOINED' | 'REMOVED';

interface BuddyUser { id: string; firstName: string | null; lastName: string | null }

interface Activity {
  id: string;
  title: string;
  activityType: string | null;
  customActivityLabel: string | null;
  startAt: string;
  endAt: string | null;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  maxParticipants: number | null;
  participantCount: number;
  status: ActivityStatus;
  visibility: 'PRIVATE' | 'FRIENDS' | 'PUBLIC';
  organizer: { id: string; firstName: string | null; lastName: string | null };
  buddyParticipants?: BuddyUser[];
}

interface Participant {
  id: string;
  status: ParticipantStatus;
  user: { id: string; firstName: string | null; lastName: string | null };
}

interface ActivityDetail extends Activity {
  participants: Participant[];
}

const TYPE_LABELS: Record<string, string> = {
  FOOTBALL: 'Football', PADEL: 'Padel', HIKING: 'Randonnée',
  FISHING: 'Pêche', RUNNING: 'Running', CYCLING: 'Vélo',
  TENNIS: 'Tennis', SWIMMING: 'Natation', BASKETBALL: 'Basketball',
  VOLLEYBALL: 'Volleyball', YOGA: 'Yoga', BOXING: 'Boxe',
  CROSSFIT: 'CrossFit', DANCE: 'Danse', PILATES: 'Pilates',
  MUSCULATION: 'Muscu', TRIATHLON: 'Triathlon', OTHER: 'Autre',
};

const TYPE_ICONS: Record<string, string> = {
  FOOTBALL: 'sports-soccer', PADEL: 'sports-tennis', HIKING: 'terrain', FISHING: 'water',
  RUNNING: 'directions-run', CYCLING: 'directions-bike', TENNIS: 'sports-tennis', SWIMMING: 'pool',
  BASKETBALL: 'sports-basketball', VOLLEYBALL: 'sports-volleyball', YOGA: 'self-improvement', BOXING: 'sports-mma',
  CROSSFIT: 'fitness-center', DANCE: 'music-note', PILATES: 'accessibility-new', MUSCULATION: 'fitness-center',
  TRIATHLON: 'pool', OTHER: 'sports',
};

function formatDate(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString('fr-MA', { weekday: 'short', day: 'numeric', month: 'short' })
    + ' · ' + d.toLocaleTimeString('fr-MA', { hour: '2-digit', minute: '2-digit' });
}

function ActivityCard({ activity, onPress, myStatus }: {
  activity: Activity;
  onPress: () => void;
  myStatus?: ParticipantStatus | null;
}) {
  const label = activity.activityType
    ? (TYPE_LABELS[activity.activityType] ?? activity.activityType)
    : activity.customActivityLabel ?? 'Activité';
  const icon = activity.activityType ? (TYPE_ICONS[activity.activityType] ?? 'sports') : 'sports';
  const isFull = activity.status === 'FULL';
  const buddies = activity.buddyParticipants ?? [];

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.8}>
      <View style={styles.cardHeader}>
        <View style={styles.cardIconWrap}>
          <MaterialIcons name={icon as any} size={20} color={LIME} />
        </View>
        <View style={styles.cardMeta}>
          <Text style={styles.cardLabel}>{label.toUpperCase()}</Text>
          {myStatus === 'INVITED' && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>INVITÉ</Text>
            </View>
          )}
          {isFull && (
            <View style={[styles.badge, { backgroundColor: '#3a1f1f' }]}>
              <Text style={[styles.badgeText, { color: '#ff7070' }]}>COMPLET</Text>
            </View>
          )}
          {buddies.length > 0 && (
            <View style={[styles.badge, { backgroundColor: '#0a2a1a', borderColor: '#2a8a5a' }]}>
              <MaterialIcons name="people" size={10} color="#22c55e" />
              <Text style={[styles.badgeText, { color: '#22c55e' }]}>
                {buddies.length === 1
                  ? (buddies[0].firstName ?? 'Buddy')
                  : `${buddies.length} buddies`}
              </Text>
            </View>
          )}
        </View>
      </View>
      <Text style={styles.cardTitle} numberOfLines={2}>{activity.title}</Text>
      <Text style={styles.cardDate}>{formatDate(activity.startAt)}</Text>
      {activity.address && (
        <View style={styles.cardRow}>
          <MaterialIcons name="place" size={13} color={ON_VARIANT} />
          <Text style={styles.cardAddress} numberOfLines={1}>{activity.address}</Text>
        </View>
      )}
      <View style={styles.cardFooter}>
        <View style={styles.cardRow}>
          <MaterialIcons name="people" size={13} color={ON_VARIANT} />
          <Text style={styles.cardCount}>
            {activity.participantCount}
            {activity.maxParticipants ? `/${activity.maxParticipants}` : ''} participants
          </Text>
        </View>
        <View style={[styles.visBadge, activity.visibility === 'PUBLIC' && styles.visBadgePublic]}>
          <Text style={styles.visText}>
            {activity.visibility === 'PRIVATE' ? 'PRIVÉ' : activity.visibility === 'FRIENDS' ? 'AMIS' : 'PUBLIC'}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const RADIUS_KM = 25;

export default function ActivitiesScreen() {
  const router = useRouter();
  const [tab, setTab] = useState<'mine' | 'discover'>('mine');
  const [discoverView, setDiscoverView] = useState<'list' | 'map'>('list');
  const [mine, setMine] = useState<ActivityDetail[]>([]);
  const [discover, setDiscover] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [userLocation, setUserLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [geoEnabled, setGeoEnabled] = useState(false);
  const locationRequested = useRef(false);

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
    } catch {
      // location not available — list mode still works
    }
  }, []);

  const loadMine = useCallback(async () => {
    try {
      const res = await api.get('/activities/mine') as { activities: ActivityDetail[] };
      setMine(res.activities);
    } catch {
      setMine([]);
    }
  }, []);

  const loadDiscover = useCallback(async () => {
    try {
      let url = '/activities?limit=50&status=OPEN';
      if (geoEnabled && userLocation) {
        url += `&lat=${userLocation.latitude}&lng=${userLocation.longitude}&radiusKm=${RADIUS_KM}`;
      }
      const res = await api.get(url) as { activities: Activity[] };
      setDiscover(res.activities);
    } catch {
      setDiscover([]);
    }
  }, [geoEnabled, userLocation]);

  const load = useCallback(async () => {
    setLoading(true);
    await Promise.all([loadMine(), loadDiscover()]);
    setLoading(false);
    setRefreshing(false);
  }, [loadMine, loadDiscover]);

  useEffect(() => { load(); }, [load]);

  // Auto-request location when switching to discover
  useEffect(() => {
    if (tab === 'discover') requestLocation();
  }, [tab, requestLocation]);

  function handleRefresh() { setRefreshing(true); load(); }

  const invitations = mine.filter(a =>
    a.participants?.some(p => p.status === 'INVITED')
  );

  const upcoming = mine.filter(a =>
    a.participants?.some(p => p.status === 'ACCEPTED' || p.status === 'JOINED') &&
    a.status !== 'CANCELLED' && a.status !== 'COMPLETED'
  );

  function getMyStatus(a: ActivityDetail): ParticipantStatus | null {
    return a.participants?.[0]?.status ?? null;
  }

  const mappableActivities = discover.filter(
    a => a.latitude !== null && a.longitude !== null
  );

  const mapRegion = userLocation
    ? { latitude: userLocation.latitude, longitude: userLocation.longitude, latitudeDelta: 0.35, longitudeDelta: 0.35 }
    : mappableActivities.length > 0
      ? { latitude: mappableActivities[0].latitude!, longitude: mappableActivities[0].longitude!, latitudeDelta: 0.35, longitudeDelta: 0.35 }
      : undefined;

  return (
    <View style={styles.screen}>
      <AppHeader title="Activités" rightIcon="people-alt" onSearch={() => router.push('/buddy-connections' as never)} />

      {/* Main tabs */}
      <View style={styles.tabRow}>
        <TouchableOpacity style={[styles.tabBtn, tab === 'mine' && styles.tabBtnActive]} onPress={() => setTab('mine')}>
          <Text style={[styles.tabBtnText, tab === 'mine' && styles.tabBtnTextActive]}>
            Mes activités {invitations.length > 0 ? `(${invitations.length})` : ''}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.tabBtn, tab === 'discover' && styles.tabBtnActive]} onPress={() => setTab('discover')}>
          <Text style={[styles.tabBtnText, tab === 'discover' && styles.tabBtnTextActive]}>Découvrir</Text>
        </TouchableOpacity>
      </View>

      {/* Discover sub-controls */}
      {tab === 'discover' && (
        <View style={styles.discoverControls}>
          <View style={styles.geoRow}>
            {geoEnabled ? (
              <View style={styles.geoTag}>
                <MaterialIcons name="my-location" size={13} color={LIME} />
                <Text style={styles.geoTagText}>Dans {RADIUS_KM} km</Text>
              </View>
            ) : (
              <TouchableOpacity style={styles.geoTag} onPress={requestLocation}>
                <MaterialIcons name="location-searching" size={13} color={ON_VARIANT} />
                <Text style={[styles.geoTagText, { color: ON_VARIANT }]}>Activer la géolocalisation</Text>
              </TouchableOpacity>
            )}
            <View style={styles.viewToggle}>
              <TouchableOpacity
                style={[styles.viewToggleBtn, discoverView === 'list' && styles.viewToggleBtnActive]}
                onPress={() => setDiscoverView('list')}
              >
                <MaterialIcons name="list" size={16} color={discoverView === 'list' ? ON_PRIMARY : ON_VARIANT} />
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.viewToggleBtn, discoverView === 'map' && styles.viewToggleBtnActive]}
                onPress={() => setDiscoverView('map')}
              >
                <MaterialIcons name="map" size={16} color={discoverView === 'map' ? ON_PRIMARY : ON_VARIANT} />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}

      {/* Map view */}
      {tab === 'discover' && discoverView === 'map' ? (
        <View style={styles.mapContainer}>
          {loading ? (
            <ActivityIndicator color={LIME} style={{ marginTop: 40 }} />
          ) : mapRegion ? (
            <MapView
              style={styles.map}
              initialRegion={mapRegion}
              showsUserLocation={geoEnabled}
            >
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
                    <View style={styles.mapPin}>
                      <MaterialIcons name={icon as any} size={18} color={LIME} />
                    </View>
                    <Callout tooltip={false} />
                  </Marker>
                );
              })}
            </MapView>
          ) : (
            <View style={styles.empty}>
              <MaterialIcons name="map" size={40} color={ON_VARIANT} />
              <Text style={styles.emptyText}>Aucune activité géolocalisée</Text>
            </View>
          )}
        </View>
      ) : (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={LIME} />}
          showsVerticalScrollIndicator={false}
        >
          {loading ? (
            <ActivityIndicator color={LIME} style={{ marginTop: 40 }} />
          ) : tab === 'mine' ? (
            <>
              {invitations.length > 0 && (
                <View style={styles.section}>
                  <Text style={styles.sectionSub}>EN ATTENTE</Text>
                  <Text style={styles.sectionTitle}>Invitations</Text>
                  {invitations.map(a => (
                    <ActivityCard key={a.id} activity={a} myStatus="INVITED" onPress={() => router.push(`/activities/${a.id}` as never)} />
                  ))}
                </View>
              )}

              <View style={styles.section}>
                <Text style={styles.sectionSub}>À VENIR</Text>
                <Text style={styles.sectionTitle}>Mes activités</Text>
                {upcoming.length === 0 ? (
                  <View style={styles.empty}>
                    <MaterialIcons name="sports" size={40} color={ON_VARIANT} />
                    <Text style={styles.emptyText}>Aucune activité à venir</Text>
                    <Text style={styles.emptySubText}>Organise ou rejoins une activité !</Text>
                  </View>
                ) : (
                  upcoming.map(a => (
                    <ActivityCard key={a.id} activity={a} myStatus={getMyStatus(a)} onPress={() => router.push(`/activities/${a.id}` as never)} />
                  ))
                )}
              </View>
            </>
          ) : (
            <View style={styles.section}>
              <Text style={styles.sectionSub}>
                {geoEnabled ? `AUTOUR DE TOI (${RADIUS_KM} KM)` : 'ACTIVITÉS PUBLIQUES'}
              </Text>
              <Text style={styles.sectionTitle}>Découvrir</Text>
              {discover.length === 0 ? (
                <View style={styles.empty}>
                  <MaterialIcons name="explore" size={40} color={ON_VARIANT} />
                  <Text style={styles.emptyText}>Aucune activité</Text>
                  <Text style={styles.emptySubText}>
                    {geoEnabled ? 'Aucune activité dans ton secteur' : 'Sois le premier à organiser !'}
                  </Text>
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

      {/* FAB */}
      <Pressable style={styles.fab} onPress={() => router.push('/activities/create' as never)}>
        <MaterialIcons name="add" size={28} color={ON_PRIMARY} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: BG },
  tabRow: { flexDirection: 'row', paddingHorizontal: 20, paddingVertical: 12, gap: 8 },
  tabBtn: {
    flex: 1, paddingVertical: 10, borderRadius: 10,
    backgroundColor: SURFACE, alignItems: 'center',
    borderWidth: 1, borderColor: SURFACE_HIGH,
  },
  tabBtnActive: { backgroundColor: '#1a2400', borderColor: LIME },
  tabBtnText: { fontFamily: 'Montserrat', fontSize: 13, fontWeight: '600', color: ON_VARIANT },
  tabBtnTextActive: { color: LIME },
  discoverControls: { paddingHorizontal: 20, paddingBottom: 8 },
  geoRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  geoTag: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: '#1a2400', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6,
    borderWidth: 1, borderColor: LIME,
  },
  geoTagText: { fontFamily: 'JetBrains Mono', fontSize: 11, fontWeight: '600', color: LIME },
  viewToggle: { flexDirection: 'row', backgroundColor: SURFACE, borderRadius: 8, borderWidth: 1, borderColor: SURFACE_HIGH },
  viewToggleBtn: { padding: 8, borderRadius: 7 },
  viewToggleBtnActive: { backgroundColor: LIME },
  mapContainer: { flex: 1 },
  map: { flex: 1 },
  mapPin: {
    backgroundColor: SURFACE, borderRadius: 20, padding: 8,
    borderWidth: 2, borderColor: LIME,
    alignItems: 'center', justifyContent: 'center',
  },
  scroll: { flex: 1 },
  content: { padding: 20, gap: 24, paddingBottom: 100 },
  section: { gap: 12 },
  sectionSub: { fontFamily: 'JetBrains Mono', fontSize: 10, fontWeight: '600', color: LIME, letterSpacing: 1.5 },
  sectionTitle: { fontFamily: 'Montserrat', fontSize: 18, fontWeight: '700', color: ON_SURFACE },
  card: {
    backgroundColor: SURFACE, borderRadius: 16, padding: 16, gap: 8,
    borderWidth: 1, borderColor: SURFACE_HIGH,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  cardIconWrap: {
    width: 36, height: 36, borderRadius: 10,
    backgroundColor: '#1a2400', alignItems: 'center', justifyContent: 'center',
  },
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
  empty: { alignItems: 'center', paddingVertical: 40, gap: 8 },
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
