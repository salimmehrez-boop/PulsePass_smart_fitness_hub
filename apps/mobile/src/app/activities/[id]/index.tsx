import { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, Alert, RefreshControl, Share,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '../../../stores/auth';
import { api } from '../../../lib/api';

const BG = '#031427';
const SURFACE = '#0b1c30';
const SURFACE_HIGH = '#1b2b3f';
const LIME = '#c3f400';
const ON_PRIMARY = '#1a2400';
const ON_SURFACE = '#d3e4fe';
const ON_VARIANT = '#8a95a8';

const TYPE_ICONS: Record<string, string> = {
  FOOTBALL: '⚽', PADEL: '🎾', HIKING: '🥾', FISHING: '🎣',
  RUNNING: '🏃', CYCLING: '🚴', TENNIS: '🎾', SWIMMING: '🏊',
  BASKETBALL: '🏀', VOLLEYBALL: '🏐', YOGA: '🧘', BOXING: '🥊',
  CROSSFIT: '💪', MUSCULATION: '🏋️', TRIATHLON: '🏊', DANCE: '💃',
  PILATES: '🤸', OTHER: '🏅',
};

const TYPE_LABELS: Record<string, string> = {
  FOOTBALL: 'Football', PADEL: 'Padel', HIKING: 'Randonnée',
  FISHING: 'Pêche', RUNNING: 'Running', CYCLING: 'Vélo',
  TENNIS: 'Tennis', SWIMMING: 'Natation', BASKETBALL: 'Basketball',
  VOLLEYBALL: 'Volleyball', YOGA: 'Yoga', BOXING: 'Boxe',
  CROSSFIT: 'CrossFit', DANCE: 'Danse', PILATES: 'Pilates',
  MUSCULATION: 'Muscu', TRIATHLON: 'Triathlon', OTHER: 'Autre',
};

type ParticipantStatus = 'INVITED' | 'ACCEPTED' | 'DECLINED' | 'JOINED' | 'REMOVED';
type CasualActivityStatus = 'OPEN' | 'FULL' | 'CANCELLED' | 'COMPLETED';

interface Participant {
  id: string;
  status: ParticipantStatus;
  user: { id: string; firstName: string | null; lastName: string | null; avatarUrl: string | null };
}

interface Activity {
  id: string;
  organizerId: string;
  activityType: string | null;
  customActivityLabel: string | null;
  title: string;
  description: string | null;
  startAt: string;
  endAt: string | null;
  address: string | null;
  maxParticipants: number | null;
  participantCount: number;
  visibility: 'PRIVATE' | 'FRIENDS' | 'PUBLIC';
  status: CasualActivityStatus;
  organizer: { id: string; firstName: string | null; lastName: string | null };
  participants: Participant[];
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('fr-MA', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  }) + ' à ' + new Date(iso).toLocaleTimeString('fr-MA', { hour: '2-digit', minute: '2-digit' });
}

function Avatar({ name, size = 40 }: { name: string; size?: number }) {
  return (
    <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2 }]}>
      <Text style={[styles.avatarText, { fontSize: size * 0.38 }]}>{name.charAt(0).toUpperCase()}</Text>
    </View>
  );
}

export default function ActivityDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuthStore();
  const [activity, setActivity] = useState<Activity | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await api.get(`/activities/${id}`) as Activity;
      setActivity(res);
    } catch (e: unknown) {
      Alert.alert('Erreur', e instanceof Error ? e.message : 'Activité introuvable');
      router.back();
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [id, router]);

  useEffect(() => { load(); }, [load]);

  if (!user) return null;

  const isOrganizer = activity?.organizerId === user.id;
  const myParticipation = activity?.participants.find(p => p.user.id === user.id);
  const myStatus = myParticipation?.status ?? null;
  const isActive = activity?.status === 'OPEN' || activity?.status === 'FULL';

  async function handleRespond(accept: boolean) {
    setActionLoading(true);
    try {
      await api.post(`/activities/${id}/respond`, { accept });
      await load();
    } catch (e: unknown) {
      Alert.alert('Erreur', e instanceof Error ? e.message : 'Impossible de répondre');
    } finally {
      setActionLoading(false);
    }
  }

  async function handleJoin() {
    setActionLoading(true);
    try {
      await api.post(`/activities/${id}/join`);
      await load();
    } catch (e: unknown) {
      Alert.alert('Erreur', e instanceof Error ? e.message : 'Impossible de rejoindre');
    } finally {
      setActionLoading(false);
    }
  }

  async function handleCancel() {
    Alert.alert(
      'Annuler l\'activité',
      'Tous les participants seront notifiés. Cette action est irréversible.',
      [
        { text: 'Non', style: 'cancel' },
        {
          text: 'Annuler l\'activité', style: 'destructive',
          onPress: async () => {
            setActionLoading(true);
            try {
              await api.delete(`/activities/${id}`);
              router.back();
            } catch (e: unknown) {
              Alert.alert('Erreur', e instanceof Error ? e.message : 'Impossible d\'annuler');
            } finally {
              setActionLoading(false);
            }
          },
        },
      ]
    );
  }

  if (loading) {
    return (
      <View style={[styles.screen, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={LIME} />
      </View>
    );
  }

  if (!activity) return null;

  const label = activity.activityType
    ? (TYPE_LABELS[activity.activityType] ?? activity.activityType)
    : activity.customActivityLabel ?? 'Activité';
  const icon = activity.activityType ? (TYPE_ICONS[activity.activityType] ?? '🏅') : '🏅';

  const accepted = activity.participants.filter(p => p.status === 'ACCEPTED' || p.status === 'JOINED');
  const pending = activity.participants.filter(p => p.status === 'INVITED');

  return (
    <SafeAreaView style={styles.screen}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <MaterialIcons name="arrow-back" size={24} color={ON_SURFACE} />
        </TouchableOpacity>
        <View style={styles.headerRight}>
          <TouchableOpacity
            style={styles.headerBtn}
            onPress={() => Share.share({
              message: `Rejoins mon activité sur PulsePass !\npulsepass://activities/${id}`,
              url: `pulsepass://activities/${id}`,
            })}
          >
            <MaterialIcons name="share" size={22} color={ON_SURFACE} />
          </TouchableOpacity>
          {isOrganizer && isActive && (
            <TouchableOpacity
              style={styles.headerBtn}
              onPress={() => router.push(`/activities/${id}/participants` as never)}
            >
              <MaterialIcons name="group" size={22} color={LIME} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={LIME} />}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero */}
        <View style={styles.hero}>
          <Text style={styles.heroIcon}>{icon}</Text>
          <Text style={styles.heroType}>{label.toUpperCase()}</Text>
          <Text style={styles.heroTitle}>{activity.title}</Text>
          {activity.status === 'CANCELLED' && (
            <View style={styles.cancelledBadge}>
              <Text style={styles.cancelledText}>ANNULÉE</Text>
            </View>
          )}
          {activity.status === 'COMPLETED' && (
            <View style={[styles.cancelledBadge, { backgroundColor: '#1b2b3f' }]}>
              <Text style={[styles.cancelledText, { color: ON_VARIANT }]}>TERMINÉE</Text>
            </View>
          )}
        </View>

        {/* Info cards */}
        <View style={styles.infoGrid}>
          <View style={styles.infoCard}>
            <MaterialIcons name="event" size={18} color={LIME} />
            <Text style={styles.infoLabel}>DATE</Text>
            <Text style={styles.infoValue}>{formatDate(activity.startAt)}</Text>
          </View>
          {activity.address && (
            <View style={styles.infoCard}>
              <MaterialIcons name="place" size={18} color={LIME} />
              <Text style={styles.infoLabel}>LIEU</Text>
              <Text style={styles.infoValue}>{activity.address}</Text>
            </View>
          )}
          <View style={styles.infoCard}>
            <MaterialIcons name="people" size={18} color={LIME} />
            <Text style={styles.infoLabel}>PARTICIPANTS</Text>
            <Text style={styles.infoValue}>
              {activity.participantCount}
              {activity.maxParticipants ? ` / ${activity.maxParticipants}` : ''} personnes
            </Text>
          </View>
          <View style={styles.infoCard}>
            <MaterialIcons name="person" size={18} color={LIME} />
            <Text style={styles.infoLabel}>ORGANISATEUR</Text>
            <Text style={styles.infoValue}>
              {[activity.organizer.firstName, activity.organizer.lastName].filter(Boolean).join(' ') || 'Anonyme'}
            </Text>
          </View>
        </View>

        {/* Description */}
        {activity.description && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Description</Text>
            <Text style={styles.descText}>{activity.description}</Text>
          </View>
        )}

        {/* Participants */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Participants ({accepted.length})</Text>
          <View style={styles.participantsRow}>
            {accepted.slice(0, 6).map(p => (
              <Avatar
                key={p.id}
                name={[p.user.firstName, p.user.lastName].filter(Boolean).join(' ') || '?'}
                size={44}
              />
            ))}
            {accepted.length > 6 && (
              <View style={[styles.avatar, { width: 44, height: 44, borderRadius: 22 }]}>
                <Text style={styles.avatarText}>+{accepted.length - 6}</Text>
              </View>
            )}
          </View>
          {pending.length > 0 && isOrganizer && (
            <Text style={styles.pendingText}>{pending.length} invitation{pending.length > 1 ? 's' : ''} en attente</Text>
          )}
        </View>

        {/* Actions */}
        {isActive && (
          <View style={styles.actionsSection}>
            {/* Invitation pending */}
            {myStatus === 'INVITED' && (
              <View style={styles.inviteCard}>
                <MaterialIcons name="mail" size={24} color={LIME} />
                <Text style={styles.inviteText}>Tu as été invité(e) à cette activité</Text>
                <View style={styles.inviteActions}>
                  <TouchableOpacity
                    style={[styles.actionBtn, styles.actionBtnOutline]}
                    onPress={() => handleRespond(false)}
                    disabled={actionLoading}
                  >
                    <Text style={[styles.actionBtnText, { color: ON_VARIANT }]}>Je ne peux pas</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.actionBtn}
                    onPress={() => handleRespond(true)}
                    disabled={actionLoading}
                  >
                    {actionLoading ? <ActivityIndicator color={ON_PRIMARY} size="small" /> : <Text style={styles.actionBtnText}>J'y vais !</Text>}
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* Join (public/friends) */}
            {!myStatus && !isOrganizer && (activity.visibility === 'PUBLIC' || activity.visibility === 'FRIENDS') && activity.status === 'OPEN' && (
              <TouchableOpacity style={styles.joinBtn} onPress={handleJoin} disabled={actionLoading} activeOpacity={0.85}>
                {actionLoading ? (
                  <ActivityIndicator color={ON_PRIMARY} />
                ) : (
                  <>
                    <MaterialIcons name="person-add" size={20} color={ON_PRIMARY} />
                    <Text style={styles.joinBtnText}>
                      {activity.visibility === 'PUBLIC' ? 'Rejoindre l\'activité' : 'Demander à rejoindre'}
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            )}

            {/* Already accepted */}
            {(myStatus === 'ACCEPTED' || myStatus === 'JOINED') && !isOrganizer && (
              <View style={styles.confirmedCard}>
                <MaterialIcons name="check-circle" size={24} color={LIME} />
                <Text style={styles.confirmedText}>Tu participes à cette activité !</Text>
              </View>
            )}

            {/* Organizer invite */}
            {isOrganizer && (
              <TouchableOpacity
                style={[styles.actionBtn, styles.outlineBtn]}
                onPress={() => router.push(`/buddy-connections` as never)}
              >
                <MaterialIcons name="person-add" size={18} color={LIME} />
                <Text style={[styles.actionBtnText, { color: LIME }]}>Inviter des buddies</Text>
              </TouchableOpacity>
            )}

            {/* Cancel (organizer) */}
            {isOrganizer && (
              <TouchableOpacity style={styles.cancelBtn} onPress={handleCancel} disabled={actionLoading}>
                <MaterialIcons name="cancel" size={18} color="#ff6b6b" />
                <Text style={styles.cancelBtnText}>Annuler l'activité</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: BG },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12 },
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  headerBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  scroll: { flex: 1 },
  content: { padding: 20, gap: 24, paddingBottom: 40 },
  hero: { alignItems: 'center', gap: 8, paddingVertical: 16 },
  heroIcon: { fontSize: 56 },
  heroType: { fontFamily: 'JetBrains Mono', fontSize: 11, fontWeight: '600', color: LIME, letterSpacing: 2 },
  heroTitle: { fontFamily: 'Montserrat', fontSize: 24, fontWeight: '700', color: ON_SURFACE, textAlign: 'center' },
  cancelledBadge: { backgroundColor: '#3a1f1f', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 4 },
  cancelledText: { fontFamily: 'JetBrains Mono', fontSize: 11, fontWeight: '700', color: '#ff6b6b', letterSpacing: 1 },
  infoGrid: { gap: 10 },
  infoCard: { backgroundColor: SURFACE, borderRadius: 14, padding: 14, gap: 4, borderWidth: 1, borderColor: SURFACE_HIGH },
  infoLabel: { fontFamily: 'JetBrains Mono', fontSize: 9, fontWeight: '600', color: LIME, letterSpacing: 1.5 },
  infoValue: { fontFamily: 'Inter', fontSize: 14, color: ON_SURFACE },
  section: { gap: 12 },
  sectionTitle: { fontFamily: 'Montserrat', fontSize: 16, fontWeight: '700', color: ON_SURFACE },
  descText: { fontFamily: 'Inter', fontSize: 14, color: ON_SURFACE, lineHeight: 22 },
  participantsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  avatar: { backgroundColor: SURFACE_HIGH, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: LIME },
  avatarText: { fontFamily: 'Montserrat', fontWeight: '700', color: LIME },
  pendingText: { fontFamily: 'Inter', fontSize: 13, color: ON_VARIANT },
  actionsSection: { gap: 12 },
  inviteCard: { backgroundColor: '#1a2400', borderRadius: 16, padding: 20, gap: 12, alignItems: 'center', borderWidth: 1, borderColor: LIME },
  inviteText: { fontFamily: 'Montserrat', fontSize: 15, fontWeight: '600', color: ON_SURFACE, textAlign: 'center' },
  inviteActions: { flexDirection: 'row', gap: 10, width: '100%' },
  actionBtn: { flex: 1, backgroundColor: LIME, borderRadius: 12, paddingVertical: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  actionBtnOutline: { backgroundColor: 'transparent', borderWidth: 1, borderColor: SURFACE_HIGH },
  actionBtnText: { fontFamily: 'Montserrat', fontSize: 14, fontWeight: '700', color: ON_PRIMARY },
  joinBtn: { backgroundColor: LIME, borderRadius: 14, paddingVertical: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  joinBtnText: { fontFamily: 'Montserrat', fontSize: 16, fontWeight: '700', color: ON_PRIMARY },
  confirmedCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#1a2400', borderRadius: 14, padding: 16, borderWidth: 1, borderColor: LIME },
  confirmedText: { fontFamily: 'Montserrat', fontSize: 14, fontWeight: '600', color: ON_SURFACE },
  outlineBtn: { backgroundColor: 'transparent', borderWidth: 1, borderColor: LIME },
  cancelBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 14 },
  cancelBtnText: { fontFamily: 'Montserrat', fontSize: 14, fontWeight: '600', color: '#ff6b6b' },
});
