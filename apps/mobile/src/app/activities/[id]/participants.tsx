import { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  ActivityIndicator, Alert,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api } from '../../../lib/api';

const BG = '#031427';
const SURFACE = '#0b1c30';
const SURFACE_HIGH = '#1b2b3f';
const LIME = '#c3f400';
const ON_PRIMARY = '#1a2400';
const ON_SURFACE = '#d3e4fe';
const ON_VARIANT = '#8a95a8';

type ParticipantStatus = 'INVITED' | 'ACCEPTED' | 'DECLINED' | 'JOINED' | 'REMOVED';

interface Participant {
  id: string;
  status: ParticipantStatus;
  invitedAt: string;
  respondedAt: string | null;
  user: { id: string; firstName: string | null; lastName: string | null };
}

interface ActivityDetail {
  id: string;
  organizerId: string;
  title: string;
  participants: Participant[];
}

const STATUS_LABELS: Record<ParticipantStatus, string> = {
  INVITED: 'En attente',
  ACCEPTED: 'Confirmé',
  JOINED: 'Rejoint',
  DECLINED: 'Décliné',
  REMOVED: 'Retiré',
};

const STATUS_COLORS: Record<ParticipantStatus, string> = {
  INVITED: '#f59e0b',
  ACCEPTED: '#22c55e',
  JOINED: '#22c55e',
  DECLINED: '#ef4444',
  REMOVED: ON_VARIANT,
};

export default function ParticipantsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [activity, setActivity] = useState<ActivityDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await api.get(`/activities/${id}`) as ActivityDetail;
      setActivity(res);
    } catch {
      router.back();
    } finally {
      setLoading(false);
    }
  }, [id, router]);

  useEffect(() => { load(); }, [load]);

  async function handleApprove(participantId: string) {
    setActionId(participantId);
    try {
      await api.patch(`/activities/${id}/participants/${participantId}`, { action: 'approve' });
      await load();
    } catch (e: unknown) {
      Alert.alert('Erreur', e instanceof Error ? e.message : 'Impossible d\'approuver');
    } finally {
      setActionId(null);
    }
  }

  async function handleRemove(participantId: string, userId: string) {
    Alert.alert('Retirer', 'Confirmer ?', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Retirer', style: 'destructive',
        onPress: async () => {
          setActionId(participantId);
          try {
            await api.patch(`/activities/${id}/participants/${participantId}`, { action: 'remove', userId });
            await load();
          } catch (e: unknown) {
            Alert.alert('Erreur', e instanceof Error ? e.message : 'Impossible de retirer');
          } finally {
            setActionId(null);
          }
        },
      },
    ]);
  }

  if (loading) {
    return (
      <View style={[styles.screen, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={LIME} />
      </View>
    );
  }

  const participants = activity?.participants.filter(p => p.status !== 'REMOVED') ?? [];
  const counts = {
    accepted: participants.filter(p => p.status === 'ACCEPTED' || p.status === 'JOINED').length,
    invited: participants.filter(p => p.status === 'INVITED').length,
    declined: participants.filter(p => p.status === 'DECLINED').length,
  };

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <MaterialIcons name="arrow-back" size={24} color={ON_SURFACE} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Participants</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Stats */}
      <View style={styles.stats}>
        <View style={styles.statItem}>
          <Text style={styles.statNum}>{counts.accepted}</Text>
          <Text style={styles.statLabel}>Confirmés</Text>
        </View>
        <View style={[styles.statDivider]} />
        <View style={styles.statItem}>
          <Text style={[styles.statNum, { color: '#f59e0b' }]}>{counts.invited}</Text>
          <Text style={styles.statLabel}>En attente</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={[styles.statNum, { color: '#ef4444' }]}>{counts.declined}</Text>
          <Text style={styles.statLabel}>Déclinés</Text>
        </View>
      </View>

      <FlatList
        data={participants}
        keyExtractor={p => p.id}
        contentContainerStyle={styles.list}
        renderItem={({ item: p }) => {
          const name = [p.user.firstName, p.user.lastName].filter(Boolean).join(' ') || 'Anonyme';
          const isLoading = actionId === p.id;
          return (
            <View style={styles.row}>
              <View style={styles.avatarCircle}>
                <Text style={styles.avatarText}>{name.charAt(0).toUpperCase()}</Text>
              </View>
              <View style={styles.rowInfo}>
                <Text style={styles.rowName}>{name}</Text>
                <View style={styles.statusRow}>
                  <View style={[styles.statusDot, { backgroundColor: STATUS_COLORS[p.status] }]} />
                  <Text style={[styles.rowStatus, { color: STATUS_COLORS[p.status] }]}>
                    {STATUS_LABELS[p.status]}
                  </Text>
                </View>
              </View>
              {isLoading ? (
                <ActivityIndicator color={LIME} size="small" />
              ) : (
                <View style={styles.rowActions}>
                  {p.status === 'INVITED' && (
                    <TouchableOpacity style={styles.approveBtn} onPress={() => handleApprove(p.id)}>
                      <MaterialIcons name="check" size={16} color={ON_PRIMARY} />
                    </TouchableOpacity>
                  )}
                  {(p.status === 'ACCEPTED' || p.status === 'JOINED') && (
                    <TouchableOpacity style={styles.removeBtn} onPress={() => handleRemove(p.id, p.user.id)}>
                      <MaterialIcons name="person-remove" size={16} color="#ff6b6b" />
                    </TouchableOpacity>
                  )}
                </View>
              )}
            </View>
          );
        }}
        ListEmptyComponent={
          <View style={styles.empty}>
            <MaterialIcons name="people" size={40} color={ON_VARIANT} />
            <Text style={styles.emptyText}>Aucun participant pour l'instant</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: BG },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, gap: 12 },
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { flex: 1, fontFamily: 'Montserrat', fontSize: 18, fontWeight: '700', color: ON_SURFACE, textAlign: 'center' },
  stats: { flexDirection: 'row', backgroundColor: SURFACE, marginHorizontal: 20, borderRadius: 14, padding: 16, marginBottom: 8, borderWidth: 1, borderColor: SURFACE_HIGH },
  statItem: { flex: 1, alignItems: 'center', gap: 4 },
  statNum: { fontFamily: 'Montserrat', fontSize: 22, fontWeight: '700', color: LIME },
  statLabel: { fontFamily: 'Inter', fontSize: 11, color: ON_VARIANT },
  statDivider: { width: 1, backgroundColor: SURFACE_HIGH },
  list: { padding: 20, gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', backgroundColor: SURFACE, borderRadius: 14, padding: 14, gap: 12, borderWidth: 1, borderColor: SURFACE_HIGH },
  avatarCircle: { width: 44, height: 44, borderRadius: 22, backgroundColor: SURFACE_HIGH, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: LIME },
  avatarText: { fontFamily: 'Montserrat', fontSize: 18, fontWeight: '700', color: LIME },
  rowInfo: { flex: 1, gap: 3 },
  rowName: { fontFamily: 'Montserrat', fontSize: 14, fontWeight: '700', color: ON_SURFACE },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  rowStatus: { fontFamily: 'Inter', fontSize: 12 },
  rowActions: { flexDirection: 'row', gap: 8 },
  approveBtn: { width: 32, height: 32, borderRadius: 8, backgroundColor: LIME, alignItems: 'center', justifyContent: 'center' },
  removeBtn: { width: 32, height: 32, borderRadius: 8, backgroundColor: '#3a1f1f', alignItems: 'center', justifyContent: 'center' },
  empty: { alignItems: 'center', paddingTop: 60, gap: 12 },
  emptyText: { fontFamily: 'Inter', fontSize: 15, color: ON_VARIANT },
});
