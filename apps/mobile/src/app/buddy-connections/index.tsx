import { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  ActivityIndicator, Alert, RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '../../stores/auth';
import { api } from '../../lib/api';

const BG = '#031427';
const SURFACE = '#0b1c30';
const SURFACE_HIGH = '#1b2b3f';
const LIME = '#c3f400';
const ON_PRIMARY = '#1a2400';
const ON_SURFACE = '#d3e4fe';
const ON_VARIANT = '#8a95a8';

interface BuddyUser {
  id: string;
  firstName: string | null;
  lastName: string | null;
  avatarUrl: string | null;
}

interface Connection {
  id: string;
  requesterId: string;
  addresseeId: string;
  status: 'PENDING' | 'ACCEPTED' | 'BLOCKED';
  message: string | null;
  createdAt: string;
  requester: BuddyUser;
  addressee: BuddyUser;
}

export default function BuddyConnectionsScreen() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [tab, setTab] = useState<'buddies' | 'requests'>('buddies');
  const [buddies, setBuddies] = useState<Connection[]>([]);
  const [requests, setRequests] = useState<Connection[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [actionId, setActionId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [buddiesRes, requestsRes] = await Promise.all([
        api.get('/buddy-connections') as Promise<{ connections: Connection[] }>,
        api.get('/buddy-connections/requests') as Promise<{ requests: Connection[] }>,
      ]);
      setBuddies(buddiesRes.connections);
      setRequests(requestsRes.requests);
    } catch {
      setBuddies([]);
      setRequests([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  function otherUser(conn: Connection): BuddyUser {
    return conn.requesterId === user?.id ? conn.addressee : conn.requester;
  }

  function displayName(u: BuddyUser) {
    return [u.firstName, u.lastName].filter(Boolean).join(' ') || 'Anonyme';
  }

  async function handleAccept(connectionId: string) {
    setActionId(connectionId);
    try {
      await api.patch(`/buddy-connections/${connectionId}`, { accept: true });
      await load();
    } catch (e: unknown) {
      Alert.alert('Erreur', e instanceof Error ? e.message : 'Impossible d\'accepter');
    } finally {
      setActionId(null);
    }
  }

  async function handleDecline(connectionId: string) {
    setActionId(connectionId);
    try {
      await api.patch(`/buddy-connections/${connectionId}`, { accept: false });
      await load();
    } catch (e: unknown) {
      Alert.alert('Erreur', e instanceof Error ? e.message : 'Impossible de refuser');
    } finally {
      setActionId(null);
    }
  }

  async function handleRemove(connectionId: string, name: string) {
    Alert.alert(`Retirer ${name}`, 'Vous ne serez plus buddies.', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Retirer', style: 'destructive',
        onPress: async () => {
          setActionId(connectionId);
          try {
            await api.delete(`/buddy-connections/${connectionId}`);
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

  const renderBuddy = ({ item }: { item: Connection }) => {
    const other = otherUser(item);
    const name = displayName(other);
    const isLoading = actionId === item.id;
    return (
      <View style={styles.row}>
        <View style={styles.avatarCircle}>
          <Text style={styles.avatarText}>{name.charAt(0).toUpperCase()}</Text>
        </View>
        <View style={styles.rowInfo}>
          <Text style={styles.rowName}>{name}</Text>
          <Text style={styles.rowSub}>Buddy</Text>
        </View>
        {isLoading ? (
          <ActivityIndicator color={LIME} size="small" />
        ) : (
          <TouchableOpacity style={styles.removeBtn} onPress={() => handleRemove(item.id, name)}>
            <MaterialIcons name="person-remove" size={18} color={ON_VARIANT} />
          </TouchableOpacity>
        )}
      </View>
    );
  };

  const renderRequest = ({ item }: { item: Connection }) => {
    const other = otherUser(item);
    const name = displayName(other);
    const isLoading = actionId === item.id;
    return (
      <View style={styles.requestCard}>
        <View style={styles.requestTop}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarText}>{name.charAt(0).toUpperCase()}</Text>
          </View>
          <View style={styles.rowInfo}>
            <Text style={styles.rowName}>{name}</Text>
            <Text style={styles.rowSub}>souhaite être ton buddy</Text>
          </View>
        </View>
        {item.message && (
          <Text style={styles.requestMessage}>"{item.message}"</Text>
        )}
        {isLoading ? (
          <ActivityIndicator color={LIME} style={{ marginTop: 8 }} />
        ) : (
          <View style={styles.requestActions}>
            <TouchableOpacity
              style={[styles.actionBtn, styles.actionBtnOutline]}
              onPress={() => handleDecline(item.id)}
            >
              <Text style={[styles.actionBtnText, { color: ON_VARIANT }]}>Refuser</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.actionBtn}
              onPress={() => handleAccept(item.id)}
            >
              <MaterialIcons name="check" size={16} color={ON_PRIMARY} />
              <Text style={styles.actionBtnText}>Accepter</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.screen}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <MaterialIcons name="arrow-back" size={24} color={ON_SURFACE} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Mes Buddies</Text>
        <TouchableOpacity style={styles.searchBtn} onPress={() => router.push('/buddy-connections/search' as never)}>
          <MaterialIcons name="person-search" size={24} color={LIME} />
        </TouchableOpacity>
      </View>

      {/* Tabs */}
      <View style={styles.tabRow}>
        <TouchableOpacity style={[styles.tabBtn, tab === 'buddies' && styles.tabBtnActive]} onPress={() => setTab('buddies')}>
          <Text style={[styles.tabBtnText, tab === 'buddies' && styles.tabBtnTextActive]}>
            Mes Buddies ({buddies.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.tabBtn, tab === 'requests' && styles.tabBtnActive]} onPress={() => setTab('requests')}>
          <Text style={[styles.tabBtnText, tab === 'requests' && styles.tabBtnTextActive]}>
            Demandes {requests.length > 0 ? `(${requests.length})` : ''}
          </Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color={LIME} />
        </View>
      ) : tab === 'buddies' ? (
        <FlatList
          data={buddies}
          keyExtractor={c => c.id}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={LIME} />}
          renderItem={renderBuddy}
          ListEmptyComponent={
            <View style={styles.empty}>
              <MaterialIcons name="people-outline" size={48} color={ON_VARIANT} />
              <Text style={styles.emptyTitle}>Aucun buddy pour l'instant</Text>
              <Text style={styles.emptyText}>Trouve des sportifs et invite-les comme buddies !</Text>
              <TouchableOpacity style={styles.searchCta} onPress={() => router.push('/buddy-connections/search' as never)}>
                <MaterialIcons name="person-search" size={18} color={ON_PRIMARY} />
                <Text style={styles.searchCtaText}>Rechercher des buddies</Text>
              </TouchableOpacity>
            </View>
          }
        />
      ) : (
        <FlatList
          data={requests}
          keyExtractor={c => c.id}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={LIME} />}
          renderItem={renderRequest}
          ListEmptyComponent={
            <View style={styles.empty}>
              <MaterialIcons name="inbox" size={48} color={ON_VARIANT} />
              <Text style={styles.emptyTitle}>Aucune demande</Text>
              <Text style={styles.emptyText}>Les demandes de buddy que tu reçois apparaîtront ici</Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: BG },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12 },
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { flex: 1, fontFamily: 'Montserrat', fontSize: 18, fontWeight: '700', color: ON_SURFACE, textAlign: 'center' },
  searchBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  tabRow: { flexDirection: 'row', paddingHorizontal: 20, paddingBottom: 12, gap: 8 },
  tabBtn: {
    flex: 1, paddingVertical: 10, borderRadius: 10,
    backgroundColor: SURFACE, alignItems: 'center',
    borderWidth: 1, borderColor: SURFACE_HIGH,
  },
  tabBtnActive: { backgroundColor: '#1a2400', borderColor: LIME },
  tabBtnText: { fontFamily: 'Montserrat', fontSize: 12, fontWeight: '600', color: ON_VARIANT },
  tabBtnTextActive: { color: LIME },
  list: { padding: 20, gap: 10, paddingBottom: 40 },
  row: { flexDirection: 'row', alignItems: 'center', backgroundColor: SURFACE, borderRadius: 14, padding: 14, gap: 12, borderWidth: 1, borderColor: SURFACE_HIGH },
  avatarCircle: { width: 48, height: 48, borderRadius: 24, backgroundColor: SURFACE_HIGH, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: LIME },
  avatarText: { fontFamily: 'Montserrat', fontSize: 20, fontWeight: '700', color: LIME },
  rowInfo: { flex: 1, gap: 2 },
  rowName: { fontFamily: 'Montserrat', fontSize: 14, fontWeight: '700', color: ON_SURFACE },
  rowSub: { fontFamily: 'Inter', fontSize: 12, color: ON_VARIANT },
  removeBtn: { width: 36, height: 36, borderRadius: 8, backgroundColor: SURFACE_HIGH, alignItems: 'center', justifyContent: 'center' },
  requestCard: { backgroundColor: SURFACE, borderRadius: 14, padding: 16, gap: 12, borderWidth: 1, borderColor: SURFACE_HIGH },
  requestTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  requestMessage: { fontFamily: 'Inter', fontSize: 13, color: ON_SURFACE, fontStyle: 'italic', paddingLeft: 4 },
  requestActions: { flexDirection: 'row', gap: 10 },
  actionBtn: { flex: 1, backgroundColor: LIME, borderRadius: 10, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  actionBtnOutline: { backgroundColor: 'transparent', borderWidth: 1, borderColor: SURFACE_HIGH },
  actionBtnText: { fontFamily: 'Montserrat', fontSize: 13, fontWeight: '700', color: ON_PRIMARY },
  empty: { alignItems: 'center', paddingTop: 60, gap: 10 },
  emptyTitle: { fontFamily: 'Montserrat', fontSize: 16, fontWeight: '700', color: ON_SURFACE },
  emptyText: { fontFamily: 'Inter', fontSize: 13, color: ON_VARIANT, textAlign: 'center', paddingHorizontal: 20 },
  searchCta: { marginTop: 8, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: LIME, borderRadius: 12, paddingHorizontal: 20, paddingVertical: 12 },
  searchCtaText: { fontFamily: 'Montserrat', fontSize: 14, fontWeight: '700', color: ON_PRIMARY },
});
