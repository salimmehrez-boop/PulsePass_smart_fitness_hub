import { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  RefreshControl,
  ActivityIndicator,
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
const LIVE_RED = '#ff4444';

interface BuddySession {
  id: string;
  title: string;
  hostName: string;
  activityType: string;
  level: string;
  spotsLeft: number;
  isLive: boolean;
  facility?: { name: string };
}

interface BuddySuggestion {
  id: string;
  firstName: string;
  lastName: string;
  compatibilityScore?: number;
  distanceKm?: number;
}

interface Challenge {
  id: string;
  title: string;
  description: string;
  targetValue: number;
  currentValue: number;
  unit: string;
  endsAt: string;
  rank?: number;
  isActive: boolean;
}

const LEVEL_LABELS: Record<string, string> = {
  BEGINNER: 'Débutant',
  INTERMEDIATE: 'Intermédiaire',
  ADVANCED: 'Avancé',
  EXPERT: 'Expert',
};

function progressPct(current: number, target: number): number {
  return Math.min(current / target, 1);
}

function formatChallengeEnds(iso: string): string {
  const diff = new Date(iso).getTime() - Date.now();
  const hours = Math.floor(diff / 3600000);
  if (hours < 24) return `Se termine dans ${hours}h`;
  return `Se termine dans ${Math.floor(hours / 24)}j`;
}

export default function CommunityScreen() {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [liveSessions, setLiveSessions] = useState<BuddySession[]>([]);
  const [suggestions, setSuggestions] = useState<BuddySuggestion[]>([]);
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [sessionsData, suggestionsData, challengesData] = await Promise.allSettled([
        api.get('/buddy-sessions?status=OPEN&limit=10') as Promise<BuddySession[]>,
        api.get('/buddy-sessions/suggestions?limit=4') as Promise<BuddySuggestion[]>,
        api.get('/challenges?limit=5') as Promise<Challenge[]>,
      ]);

      if (sessionsData.status === 'fulfilled') setLiveSessions(sessionsData.value);
      if (suggestionsData.status === 'fulfilled') setSuggestions(suggestionsData.value);
      if (challengesData.status === 'fulfilled') setChallenges(challengesData.value);
    } catch {
      // fail silently, show empty state
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function handleRefresh() {
    setRefreshing(true);
    loadData();
  }

  const filteredSessions = liveSessions.filter(s =>
    !search ||
    s.title?.toLowerCase().includes(search.toLowerCase()) ||
    s.hostName?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <View style={styles.screen}>
      <AppHeader title="Communauté" rightIcon="bar-chart" />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={LIME} />}
        showsVerticalScrollIndicator={false}
      >
        {/* Search bar */}
        <View style={styles.searchBar}>
          <MaterialIcons name="search" size={18} color={ON_VARIANT} />
          <TextInput
            style={styles.searchInput}
            placeholder="Trouver un partenaire d'entraînement..."
            placeholderTextColor={ON_VARIANT}
            value={search}
            onChangeText={setSearch}
          />
        </View>

        {/* Buddy System - Sessions en Direct */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionSub}>BUDDY SYSTEM</Text>
              <Text style={styles.sectionTitle}>Sessions en Direct</Text>
            </View>
            <TouchableOpacity onPress={() => router.push('/buddy-sessions')}>
              <Text style={styles.seeAll}>VOIR TOUT</Text>
            </TouchableOpacity>
          </View>

          {loading ? (
            <ActivityIndicator color={LIME} style={{ marginTop: 16 }} />
          ) : filteredSessions.length === 0 ? (
            <View style={styles.emptyCard}>
              <MaterialIcons name="groups" size={32} color={ON_VARIANT} />
              <Text style={styles.emptyText}>Aucune session live pour l'instant</Text>
              <TouchableOpacity
                style={styles.createBtn}
                onPress={() => router.push('/buddy-sessions')}
              >
                <Text style={styles.createBtnText}>+ Créer une session</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.hScroll}>
              {filteredSessions.map(session => (
                <View key={session.id} style={styles.liveCard}>
                  {/* Avatar placeholder */}
                  <View style={styles.avatarCircle}>
                    <Text style={styles.avatarText}>
                      {session.hostName?.charAt(0) ?? '?'}
                    </Text>
                    {session.isLive && (
                      <View style={styles.liveDot} />
                    )}
                  </View>

                  <View style={styles.liveCardInfo}>
                    <View style={styles.liveRow}>
                      <Text style={styles.hostName}>{session.hostName}</Text>
                      {session.isLive && (
                        <View style={styles.liveBadge}>
                          <Text style={styles.liveBadgeText}>● LIVE</Text>
                        </View>
                      )}
                    </View>
                    <Text style={styles.liveTitle} numberOfLines={1}>
                      {session.title}
                    </Text>
                    <Text style={styles.liveDetail}>
                      {LEVEL_LABELS[session.level] ?? session.level}
                      {session.spotsLeft != null && ` • ${session.spotsLeft} place${session.spotsLeft > 1 ? 's' : ''} restante${session.spotsLeft > 1 ? 's' : ''}`}
                    </Text>
                    <TouchableOpacity
                      style={styles.joinBtn}
                      onPress={() => router.push('/buddy-sessions')}
                    >
                      <Text style={styles.joinBtnText}>
                        Rejoindre {session.hostName?.split(' ')[0]}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </ScrollView>
          )}
        </View>

        {/* Suggestions pour vous */}
        {suggestions.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Suggestions pour vous</Text>
            <View style={styles.suggestionsGrid}>
              {suggestions.slice(0, 4).map(user => (
                <View key={user.id} style={styles.suggestionCard}>
                  <View style={styles.suggestionAvatar}>
                    <Text style={styles.suggestionAvatarText}>
                      {user.firstName?.charAt(0) ?? '?'}
                    </Text>
                  </View>
                  <Text style={styles.suggestionName}>{user.firstName}</Text>
                  {user.compatibilityScore != null && (
                    <View style={styles.compatBadge}>
                      <Text style={styles.compatText}>{user.compatibilityScore}% COMPATIBLE</Text>
                    </View>
                  )}
                  {user.distanceKm != null && (
                    <Text style={styles.distanceText}>À {(user.distanceKm * 1000).toFixed(0)}M D'ICI</Text>
                  )}
                  <TouchableOpacity style={styles.challengeBtn}>
                    <Text style={styles.challengeBtnText}>Défier</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Défis Communautaires */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Défis Communautaires</Text>

          {challenges.length === 0 && !loading ? (
            <View style={styles.emptyCard}>
              <MaterialIcons name="emoji-events" size={32} color={ON_VARIANT} />
              <Text style={styles.emptyText}>Aucun défi actif</Text>
            </View>
          ) : (
            challenges.map(ch => (
              <View key={ch.id} style={styles.challengeCard}>
                {ch.isActive && (
                  <View style={styles.activeBadge}>
                    <Text style={styles.activeBadgeText}>ACTIF</Text>
                  </View>
                )}
                <Text style={styles.challengeTitle}>{ch.title}</Text>
                <View style={styles.progressRow}>
                  <Text style={styles.progressText}>Votre progression</Text>
                  <Text style={styles.progressValue} numberOfLines={1}>
                    {ch.currentValue.toLocaleString('fr-FR')} / {ch.targetValue.toLocaleString('fr-FR')}
                  </Text>
                </View>
                <View style={styles.progressBg}>
                  <View
                    style={[
                      styles.progressFill,
                      { width: `${progressPct(ch.currentValue, ch.targetValue) * 100}%` },
                    ]}
                  />
                </View>
                {ch.rank != null && (
                  <Text style={styles.rankText}>Classement #{ch.rank}</Text>
                )}
                <Text style={styles.endsText}>{formatChallengeEnds(ch.endsAt)}</Text>
              </View>
            ))
          )}

          {/* Events link */}
          <TouchableOpacity
            style={styles.eventsLink}
            onPress={() => router.push('/(tabs)/events' as never)}
          >
            <MaterialIcons name="event-available" size={20} color={LIME} />
            <Text style={styles.eventsLinkText}>Voir les Événements & Tournois</Text>
            <MaterialIcons name="chevron-right" size={20} color={ON_VARIANT} />
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: BG,
  },
  scroll: {
    flex: 1,
  },
  content: {
    padding: 20,
    gap: 24,
    paddingBottom: 80,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: SURFACE,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 10,
    borderWidth: 1,
    borderColor: SURFACE_HIGH,
  },
  searchInput: {
    flex: 1,
    fontFamily: 'Inter',
    fontSize: 14,
    color: ON_SURFACE,
  },
  section: {
    gap: 14,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  sectionSub: {
    fontFamily: 'JetBrains Mono',
    fontSize: 10,
    fontWeight: '600',
    color: LIME,
    letterSpacing: 1.5,
    marginBottom: 2,
  },
  sectionTitle: {
    fontFamily: 'Montserrat',
    fontSize: 18,
    fontWeight: '700',
    color: ON_SURFACE,
  },
  seeAll: {
    fontFamily: 'JetBrains Mono',
    fontSize: 10,
    fontWeight: '600',
    color: LIME,
    letterSpacing: 1,
  },
  hScroll: {
    marginHorizontal: -20,
    paddingHorizontal: 20,
  },
  liveCard: {
    flexDirection: 'row',
    backgroundColor: SURFACE,
    borderRadius: 16,
    padding: 16,
    gap: 14,
    marginRight: 12,
    width: 260,
    borderWidth: 1,
    borderColor: SURFACE_HIGH,
  },
  avatarCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#1b2b3f',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: LIME,
    position: 'relative',
  },
  avatarText: {
    fontFamily: 'Montserrat',
    fontSize: 22,
    fontWeight: '700',
    color: LIME,
  },
  liveDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: LIVE_RED,
    borderWidth: 2,
    borderColor: SURFACE,
  },
  liveCardInfo: {
    flex: 1,
    gap: 4,
  },
  liveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  hostName: {
    fontFamily: 'Montserrat',
    fontSize: 14,
    fontWeight: '700',
    color: ON_SURFACE,
  },
  liveBadge: {
    backgroundColor: LIVE_RED,
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  liveBadgeText: {
    fontFamily: 'JetBrains Mono',
    fontSize: 9,
    fontWeight: '700',
    color: '#fff',
    letterSpacing: 0.5,
  },
  liveTitle: {
    fontFamily: 'Montserrat',
    fontSize: 13,
    fontWeight: '600',
    color: LIME,
  },
  liveDetail: {
    fontFamily: 'Inter',
    fontSize: 11,
    color: ON_VARIANT,
  },
  joinBtn: {
    marginTop: 6,
    backgroundColor: LIME,
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: 'center',
  },
  joinBtnText: {
    fontFamily: 'Montserrat',
    fontSize: 12,
    fontWeight: '700',
    color: ON_PRIMARY,
  },
  emptyCard: {
    backgroundColor: SURFACE,
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: SURFACE_HIGH,
  },
  emptyText: {
    fontFamily: 'Inter',
    fontSize: 14,
    color: ON_VARIANT,
    textAlign: 'center',
  },
  createBtn: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: LIME,
  },
  createBtnText: {
    fontFamily: 'Montserrat',
    fontSize: 13,
    fontWeight: '600',
    color: LIME,
  },
  suggestionsGrid: {
    flexDirection: 'row',
    gap: 12,
    flexWrap: 'wrap',
  },
  suggestionCard: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: SURFACE,
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: SURFACE_HIGH,
  },
  suggestionAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#1b2b3f',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: SURFACE_HIGH,
  },
  suggestionAvatarText: {
    fontFamily: 'Montserrat',
    fontSize: 24,
    fontWeight: '700',
    color: ON_SURFACE,
  },
  suggestionName: {
    fontFamily: 'Montserrat',
    fontSize: 15,
    fontWeight: '700',
    color: ON_SURFACE,
  },
  compatBadge: {
    backgroundColor: '#1a2400',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: LIME,
  },
  compatText: {
    fontFamily: 'JetBrains Mono',
    fontSize: 9,
    fontWeight: '700',
    color: LIME,
    letterSpacing: 0.5,
  },
  distanceText: {
    fontFamily: 'JetBrains Mono',
    fontSize: 10,
    color: ON_VARIANT,
    letterSpacing: 0.5,
  },
  challengeBtn: {
    backgroundColor: SURFACE_HIGH,
    borderRadius: 8,
    paddingHorizontal: 20,
    paddingVertical: 8,
    marginTop: 4,
  },
  challengeBtnText: {
    fontFamily: 'Montserrat',
    fontSize: 12,
    fontWeight: '600',
    color: ON_SURFACE,
  },
  challengeCard: {
    backgroundColor: SURFACE,
    borderRadius: 16,
    padding: 16,
    gap: 8,
    borderWidth: 1,
    borderColor: SURFACE_HIGH,
  },
  activeBadge: {
    alignSelf: 'flex-start',
    backgroundColor: LIME,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  activeBadgeText: {
    fontFamily: 'JetBrains Mono',
    fontSize: 9,
    fontWeight: '700',
    color: ON_PRIMARY,
    letterSpacing: 1,
  },
  challengeTitle: {
    fontFamily: 'Montserrat',
    fontSize: 16,
    fontWeight: '700',
    color: ON_SURFACE,
  },
  progressRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressText: {
    fontFamily: 'Inter',
    fontSize: 12,
    color: ON_VARIANT,
  },
  progressValue: {
    fontFamily: 'JetBrains Mono',
    fontSize: 12,
    fontWeight: '600',
    color: LIME,
  },
  progressBg: {
    height: 6,
    backgroundColor: SURFACE_HIGH,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: 6,
    backgroundColor: LIME,
    borderRadius: 3,
  },
  rankText: {
    fontFamily: 'JetBrains Mono',
    fontSize: 11,
    color: ON_VARIANT,
    letterSpacing: 0.5,
  },
  endsText: {
    fontFamily: 'Inter',
    fontSize: 12,
    color: ON_VARIANT,
  },
  eventsLink: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: SURFACE,
    borderRadius: 14,
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: SURFACE_HIGH,
  },
  eventsLinkText: {
    flex: 1,
    fontFamily: 'Montserrat',
    fontSize: 14,
    fontWeight: '600',
    color: ON_SURFACE,
  },
});
