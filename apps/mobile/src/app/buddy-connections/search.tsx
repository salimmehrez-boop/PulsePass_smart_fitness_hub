import { useState, useCallback, useRef } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  TextInput, ActivityIndicator, Alert, Keyboard,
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

interface UserResult {
  id: string;
  firstName: string | null;
  lastName: string | null;
  avatarUrl: string | null;
  connectionStatus: 'NONE' | 'PENDING_SENT' | 'PENDING_RECEIVED' | 'ACCEPTED' | 'BLOCKED';
  connectionId: string | null;
}

export default function BuddySearchScreen() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<UserResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [actionId, setActionId] = useState<string | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const search = useCallback(async (q: string) => {
    if (!q.trim() || q.trim().length < 2) { setResults([]); return; }
    setSearching(true);
    try {
      const encoded = encodeURIComponent(q.trim());
      const res = await api.get(`/users/search?q=${encoded}&limit=20`) as { users: UserResult[] };
      setResults(res.users.filter(u => u.id !== user?.id));
    } catch {
      setResults([]);
    } finally {
      setSearching(false);
    }
  }, [user?.id]);

  function handleQueryChange(text: string) {
    setQuery(text);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => search(text), 400);
  }

  async function handleSendRequest(targetUser: UserResult) {
    setActionId(targetUser.id);
    try {
      await api.post('/buddy-connections', { addresseeId: targetUser.id });
      setResults(prev => prev.map(u =>
        u.id === targetUser.id ? { ...u, connectionStatus: 'PENDING_SENT' } : u
      ));
    } catch (e: unknown) {
      Alert.alert('Erreur', e instanceof Error ? e.message : 'Impossible d\'envoyer la demande');
    } finally {
      setActionId(null);
    }
  }

  async function handleAccept(targetUser: UserResult) {
    if (!targetUser.connectionId) return;
    setActionId(targetUser.id);
    try {
      await api.patch(`/buddy-connections/${targetUser.connectionId}`, { accept: true });
      setResults(prev => prev.map(u =>
        u.id === targetUser.id ? { ...u, connectionStatus: 'ACCEPTED' } : u
      ));
    } catch (e: unknown) {
      Alert.alert('Erreur', e instanceof Error ? e.message : 'Impossible d\'accepter');
    } finally {
      setActionId(null);
    }
  }

  function renderAction(item: UserResult) {
    const isLoading = actionId === item.id;
    if (isLoading) return <ActivityIndicator color={LIME} size="small" />;

    switch (item.connectionStatus) {
      case 'ACCEPTED':
        return (
          <View style={styles.statusTag}>
            <MaterialIcons name="check" size={14} color={LIME} />
            <Text style={styles.statusTagText}>Buddy</Text>
          </View>
        );
      case 'PENDING_SENT':
        return (
          <View style={[styles.statusTag, { borderColor: ON_VARIANT }]}>
            <MaterialIcons name="hourglass-empty" size={14} color={ON_VARIANT} />
            <Text style={[styles.statusTagText, { color: ON_VARIANT }]}>Envoyé</Text>
          </View>
        );
      case 'PENDING_RECEIVED':
        return (
          <TouchableOpacity style={styles.addBtn} onPress={() => handleAccept(item)}>
            <MaterialIcons name="check" size={16} color={ON_PRIMARY} />
            <Text style={styles.addBtnText}>Accepter</Text>
          </TouchableOpacity>
        );
      case 'BLOCKED':
        return null;
      default:
        return (
          <TouchableOpacity style={styles.addBtn} onPress={() => handleSendRequest(item)}>
            <MaterialIcons name="person-add" size={16} color={ON_PRIMARY} />
            <Text style={styles.addBtnText}>Ajouter</Text>
          </TouchableOpacity>
        );
    }
  }

  return (
    <SafeAreaView style={styles.screen}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <MaterialIcons name="arrow-back" size={24} color={ON_SURFACE} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Trouver des buddies</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Search bar */}
      <View style={styles.searchBar}>
        <MaterialIcons name="search" size={20} color={ON_VARIANT} />
        <TextInput
          style={styles.searchInput}
          placeholder="Rechercher par prénom ou nom..."
          placeholderTextColor={ON_VARIANT}
          value={query}
          onChangeText={handleQueryChange}
          autoFocus
          returnKeyType="search"
          onSubmitEditing={() => { Keyboard.dismiss(); search(query); }}
        />
        {query.length > 0 && (
          <TouchableOpacity onPress={() => { setQuery(''); setResults([]); }}>
            <MaterialIcons name="clear" size={18} color={ON_VARIANT} />
          </TouchableOpacity>
        )}
      </View>

      {searching && (
        <View style={styles.searchingRow}>
          <ActivityIndicator size="small" color={LIME} />
          <Text style={styles.searchingText}>Recherche en cours...</Text>
        </View>
      )}

      <FlatList
        data={results}
        keyExtractor={u => u.id}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) => {
          const name = [item.firstName, item.lastName].filter(Boolean).join(' ') || 'Anonyme';
          return (
            <View style={styles.row}>
              <View style={styles.avatarCircle}>
                <Text style={styles.avatarText}>{name.charAt(0).toUpperCase()}</Text>
              </View>
              <View style={styles.rowInfo}>
                <Text style={styles.rowName}>{name}</Text>
              </View>
              <View style={styles.actionSlot}>
                {renderAction(item)}
              </View>
            </View>
          );
        }}
        ListEmptyComponent={
          !searching && query.length >= 2 ? (
            <View style={styles.empty}>
              <MaterialIcons name="search-off" size={44} color={ON_VARIANT} />
              <Text style={styles.emptyTitle}>Aucun résultat</Text>
              <Text style={styles.emptyText}>Essaie un autre nom</Text>
            </View>
          ) : !searching && query.length === 0 ? (
            <View style={styles.hint}>
              <MaterialIcons name="people" size={44} color={SURFACE_HIGH} />
              <Text style={styles.hintText}>Tape un nom pour rechercher</Text>
            </View>
          ) : null
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: BG },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12 },
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { flex: 1, fontFamily: 'Montserrat', fontSize: 18, fontWeight: '700', color: ON_SURFACE, textAlign: 'center' },
  searchBar: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: SURFACE, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12,
    marginHorizontal: 20, marginBottom: 12, borderWidth: 1, borderColor: SURFACE_HIGH,
  },
  searchInput: { flex: 1, fontFamily: 'Inter', fontSize: 15, color: ON_SURFACE },
  searchingRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 24, paddingBottom: 8 },
  searchingText: { fontFamily: 'Inter', fontSize: 13, color: ON_VARIANT },
  list: { padding: 20, gap: 10, paddingTop: 8, paddingBottom: 40 },
  row: { flexDirection: 'row', alignItems: 'center', backgroundColor: SURFACE, borderRadius: 14, padding: 14, gap: 12, borderWidth: 1, borderColor: SURFACE_HIGH },
  avatarCircle: { width: 48, height: 48, borderRadius: 24, backgroundColor: SURFACE_HIGH, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: LIME },
  avatarText: { fontFamily: 'Montserrat', fontSize: 20, fontWeight: '700', color: LIME },
  rowInfo: { flex: 1, gap: 2 },
  rowName: { fontFamily: 'Montserrat', fontSize: 14, fontWeight: '700', color: ON_SURFACE },
  actionSlot: { minWidth: 80, alignItems: 'flex-end' },
  addBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: LIME, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8,
  },
  addBtnText: { fontFamily: 'Montserrat', fontSize: 12, fontWeight: '700', color: ON_PRIMARY },
  statusTag: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6,
    borderWidth: 1, borderColor: LIME,
  },
  statusTagText: { fontFamily: 'JetBrains Mono', fontSize: 11, fontWeight: '600', color: LIME },
  empty: { alignItems: 'center', paddingTop: 48, gap: 8 },
  emptyTitle: { fontFamily: 'Montserrat', fontSize: 16, fontWeight: '700', color: ON_SURFACE },
  emptyText: { fontFamily: 'Inter', fontSize: 13, color: ON_VARIANT },
  hint: { alignItems: 'center', paddingTop: 64, gap: 12 },
  hintText: { fontFamily: 'Inter', fontSize: 14, color: ON_VARIANT },
});
