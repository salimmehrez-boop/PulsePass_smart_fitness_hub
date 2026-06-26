import { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  RefreshControl, ActivityIndicator, Pressable,
} from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import { AppHeader } from '../../components/AppHeader';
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

interface Activity {
  id: string;
  title: string;
  activityType: string | null;
  customActivityLabel: string | null;
  startAt: string;
  endAt: string | null;
  address: string | null;
  maxParticipants: number | null;
  participantCount: number;
  status: ActivityStatus;
  visibility: 'PRIVATE' | 'FRIENDS' | 'PUBLIC';
  organizer: { id: string; firstName: string | null; lastName: string | null };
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
  FOOTBALL: '⚽', PADEL: '🎾', HIKING: '🥾', FISHING: '🎣',
  RUNNING: '🏃', CYCLING: '🚴', TENNIS: '🎾', SWIMMING: '🏊',
  BASKETBALL: '🏀', VOLLEYBALL: '🏐', YOGA: '🧘', BOXING: '🥊',
  CROSSFIT: '💪', DANCE: '💃', PILATES: '🤸', MUSCULATION: '🏋️',
  TRIATHLON: '🏊', OTHER: '🏅',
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
  const icon = activity.activityType ? (TYPE_ICONS[activity.activityType] ?? '🏅') : '🏅';
  const isFull = activity.status === 'FULL';

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.8}>
      <View style={styles.cardHeader}>
        <Text style={styles.cardIcon}>{icon}</Text>
        <View style={styles.cardMeta}>
          <Text style={styles.cardLabel}>{label.toUpperCase()}</Text>
          {myStatus === 'INVITED' && (
            <View style={styles.invitedBadge}>
              <Text style={styles.invitedBadgeText}>INVITÉ</Text>
            </View>
          )}
          {isFull && (
            <View style={[styles.invitedBadge, { backgroundColor: '#3a1f1f' }]}>
              <Text style={[styles.invitedBadgeText, { color: '#ff7070' }]}>COMPLET</Text>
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

export default function ActivitiesScreen() {
  const router = useRouter();
  const [tab, setTab] = useState<'mine' | 'discover'>('mine');
  const [mine, setMine] = useState<ActivityDetail[]>([]);
  const [discover, setDiscover] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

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
      const res = await api.get('/activities?limit=30') as { activities: Activity[] };
      setDiscover(res.activities);
    } catch {
      setDiscover([]);
    }
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    await Promise.all([loadMine(), loadDiscover()]);
    setLoading(false);
    setRefreshing(false);
  }, [loadMine, loadDiscover]);

  useEffect(() => { load(); }, [load]);

  function handleRefresh() { setRefreshing(true); load(); }

  const invitations = mine.filter(a => {
    const me = a.participants?.find(p => p.status === 'INVITED');
    return !!me;
  });

  const upcoming = mine.filter(a => {
    const me = a.participants?.find(p => p.status === 'ACCEPTED' || p.status === 'JOINED');
    return !!me && a.status !== 'CANCELLED' && a.status !== 'COMPLETED';
  });

  function getMyStatus(a: ActivityDetail): ParticipantStatus | null {
    return a.participants?.[0]?.status ?? null;
  }

  return (
    <View style={styles.screen}>
      <AppHeader title="Activités" rightIcon="people-alt" onSearch={() => router.push('/buddy-connections' as never)} />

      {/* Tabs */}
      <View style={styles.tabRow}>
        <TouchableOpacity style={[styles.tabBtn, tab === 'mine' && styles.tabBtnActive]} onPress={() => setTab('mine')}>
          <Text style={[styles.tabBtnText, tab === 'mine' && styles.tabBtnTextActive]}>
            Mes activités {invitations.length > 0 ? `(${invitations.length} 🔔)` : ''}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.tabBtn, tab === 'discover' && styles.tabBtnActive]} onPress={() => setTab('discover')}>
          <Text style={[styles.tabBtnText, tab === 'discover' && styles.tabBtnTextActive]}>Découvrir</Text>
        </TouchableOpacity>
      </View>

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
            {/* Invitations pending */}
            {invitations.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionSub}>EN ATTENTE</Text>
                <Text style={styles.sectionTitle}>Invitations</Text>
                {invitations.map(a => (
                  <ActivityCard key={a.id} activity={a} myStatus="INVITED" onPress={() => router.push(`/activities/${a.id}` as never)} />
                ))}
              </View>
            )}

            {/* Upcoming */}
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
            <Text style={styles.sectionSub}>AUTOUR DE TOI</Text>
            <Text style={styles.sectionTitle}>Activités publiques</Text>
            {discover.length === 0 ? (
              <View style={styles.empty}>
                <MaterialIcons name="explore" size={40} color={ON_VARIANT} />
                <Text style={styles.emptyText}>Aucune activité publique</Text>
                <Text style={styles.emptySubText}>Sois le premier à organiser !</Text>
              </View>
            ) : (
              discover.map(a => (
                <ActivityCard key={a.id} activity={a} onPress={() => router.push(`/activities/${a.id}` as never)} />
              ))
            )}
          </View>
        )}
      </ScrollView>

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
  cardIcon: { fontSize: 24 },
  cardMeta: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  cardLabel: { fontFamily: 'JetBrains Mono', fontSize: 10, fontWeight: '600', color: LIME, letterSpacing: 1 },
  invitedBadge: {
    backgroundColor: '#1a2400', borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2,
    borderWidth: 1, borderColor: LIME,
  },
  invitedBadgeText: { fontFamily: 'JetBrains Mono', fontSize: 9, fontWeight: '700', color: LIME, letterSpacing: 0.5 },
  cardTitle: { fontFamily: 'Montserrat', fontSize: 16, fontWeight: '700', color: ON_SURFACE },
  cardDate: { fontFamily: 'Inter', fontSize: 13, color: ON_VARIANT },
  cardRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  cardAddress: { fontFamily: 'Inter', fontSize: 12, color: ON_VARIANT, flex: 1 },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardCount: { fontFamily: 'Inter', fontSize: 12, color: ON_VARIANT },
  visBadge: {
    backgroundColor: SURFACE_HIGH, borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2,
  },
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
