import { useState, useCallback, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Typography, kineticTokens } from '@pulsepass/ui';
import { MaterialIcons } from '@expo/vector-icons';
import { api } from '../../lib/api';
import { getAccessToken } from '../../lib/secureStorage';

type TournamentStatus = 'DRAFT' | 'OPEN' | 'ONGOING' | 'COMPLETED' | 'CANCELLED';
type TournamentFormat = 'ROUND_ROBIN' | 'SINGLE_ELIMINATION' | 'GROUPS_THEN_FINAL';

interface Participant {
  id: string;
  seed: number | null;
  status: 'ACTIVE' | 'WITHDRAWN';
  user: { id: string; firstName: string | null; lastName: string | null };
}

interface Match {
  id: string;
  round: number;
  position: number;
  homeParticipantId: string | null;
  awayParticipantId: string | null;
  homeScore: number | null;
  awayScore: number | null;
  status: 'SCHEDULED' | 'COMPLETED' | 'DISPUTED' | 'CANCELLED';
  homeParticipant?: Participant;
  awayParticipant?: Participant;
}

interface Tournament {
  id: string;
  name: string;
  sport: string;
  format: TournamentFormat;
  status: TournamentStatus;
  startAt: string;
  endAt: string;
  address?: string;
  price: number;
  maxParticipants: number;
  placesLeft: number;
  creatorId: string;
  participants: Participant[];
  matches: Match[];
  ranking: Array<Participant & { stats?: { points: number; wins: number; draws: number; losses: number } }>;
}

interface BracketRound {
  round: number;
  matches: Match[];
}

interface BracketData {
  format: TournamentFormat;
  status: TournamentStatus;
  rounds: BracketRound[];
}

const FORMAT_LABELS: Record<TournamentFormat, string> = {
  ROUND_ROBIN: 'Round Robin',
  SINGLE_ELIMINATION: 'Élimination directe',
  GROUPS_THEN_FINAL: 'Groupes + Finale',
};

const STATUS_COLORS: Record<TournamentStatus, string> = {
  DRAFT: '#666',
  OPEN: '#297E2D',
  ONGOING: '#0072EE',
  COMPLETED: '#444',
  CANCELLED: '#93000a',
};

const STATUS_LABELS: Record<TournamentStatus, string> = {
  DRAFT: 'Brouillon',
  OPEN: 'Inscriptions ouvertes',
  ONGOING: 'En cours',
  COMPLETED: 'Terminé',
  CANCELLED: 'Annulé',
};

function participantName(p: Participant | null | undefined) {
  if (!p) return 'BYE';
  const fn = p.user.firstName ?? '';
  const ln = p.user.lastName ?? '';
  return `${fn} ${ln}`.trim() || 'Participant';
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
}

function formatPrice(price: number) {
  if (price === 0) return 'Gratuit';
  return `${(price / 100).toFixed(2)} €`;
}

function MatchCard({ match }: { match: Match }) {
  const statusColor =
    match.status === 'COMPLETED'
      ? '#297E2D'
      : match.status === 'DISPUTED'
        ? '#FF6B42'
        : '#666';

  return (
    <View style={styles.matchCard}>
      <View style={styles.matchRow}>
        <Typography variant="body" style={styles.matchName} numberOfLines={1}>
          {participantName(match.homeParticipant)}
        </Typography>
        <Typography variant="label" style={styles.matchScore}>
          {match.homeScore ?? '-'} : {match.awayScore ?? '-'}
        </Typography>
        <Typography variant="body" style={[styles.matchName, { textAlign: 'right' }]} numberOfLines={1}>
          {participantName(match.awayParticipant)}
        </Typography>
      </View>
      <Typography variant="label" style={[styles.matchStatus, { color: statusColor }]}>
        {match.status === 'COMPLETED'
          ? 'TERMINÉ'
          : match.status === 'DISPUTED'
            ? 'LITIGE'
            : 'PROGRAMMÉ'}
      </Typography>
    </View>
  );
}

type ActiveTab = 'PARTICIPANTS' | 'BRACKET' | 'CLASSEMENT';

export default function TournamentDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [bracket, setBracket] = useState<BracketData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>('PARTICIPANTS');
  const [joining, setJoining] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  useEffect(() => {
    getAccessToken()
      .then(token => {
        if (!token) return;
        const payload = JSON.parse(atob(token.split('.')[1])) as { sub: string };
        setCurrentUserId(payload.sub);
      })
      .catch(() => null);
  }, []);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const [t, b] = await Promise.all([
        api.get(`/tournaments/${id}`) as Promise<Tournament>,
        api.get(`/tournaments/${id}/bracket`) as Promise<BracketData>,
      ]);
      setTournament(t);
      setBracket(b);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur de chargement');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  const isParticipant = currentUserId
    ? tournament?.participants.some(p => p.user.id === currentUserId && p.status === 'ACTIVE')
    : false;
  const isCreator = currentUserId && tournament?.creatorId === currentUserId;

  async function handleJoin() {
    if (!id) return;
    setJoining(true);
    try {
      if (isParticipant) {
        await api.delete(`/tournaments/${id}/join`);
      } else {
        await api.post(`/tournaments/${id}/join`);
      }
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur');
    } finally {
      setJoining(false);
    }
  }

  async function handlePublish() {
    if (!id) return;
    setPublishing(true);
    try {
      await api.post(`/tournaments/${id}/publish`);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur de publication');
    } finally {
      setPublishing(false);
    }
  }

  if (loading) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator color={kineticTokens.colors['primary-container']} />
      </View>
    );
  }

  if (error || !tournament) {
    return (
      <View style={[styles.container, styles.centered]}>
        <Typography variant="body" style={styles.errorText}>
          {error ?? 'Tournoi introuvable'}
        </Typography>
        <TouchableOpacity style={styles.retryBtn} onPress={() => void load()}>
          <Typography variant="label" style={styles.retryText}>RÉESSAYER</Typography>
        </TouchableOpacity>
      </View>
    );
  }

  const canJoin =
    tournament.status === 'OPEN' || tournament.status === 'DRAFT';

  const hasOngoingMatch =
    isParticipant &&
    tournament.matches.some(
      m =>
        (m.homeParticipant?.user.id === currentUserId || m.awayParticipant?.user.id === currentUserId) &&
        (m.status === 'SCHEDULED' || m.status === 'DISPUTED')
    );

  return (
    <View style={styles.container}>
      <ScrollView>
        {/* Header */}
        <View style={styles.heroSection}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <MaterialIcons name="arrow-back" size={24} color={kineticTokens.colors['on-surface']} />
          </TouchableOpacity>

          <View style={styles.badges}>
            <View style={[styles.statusBadge, { backgroundColor: STATUS_COLORS[tournament.status] }]}>
              <Typography variant="label" style={styles.badgeText}>
                {STATUS_LABELS[tournament.status].toUpperCase()}
              </Typography>
            </View>
            <View style={styles.sportBadge}>
              <Typography variant="label" style={styles.badgeText}>
                {tournament.sport}
              </Typography>
            </View>
          </View>

          <Typography variant="headline" style={styles.title}>
            {tournament.name}
          </Typography>
          <Typography variant="body" style={styles.formatLabel}>
            {FORMAT_LABELS[tournament.format]}
          </Typography>

          <View style={styles.infoRow}>
            <MaterialIcons name="calendar-today" size={14} color={kineticTokens.colors['on-surface-variant']} />
            <Typography variant="body" style={styles.infoText}>
              {formatDate(tournament.startAt)}
            </Typography>
          </View>
          {tournament.address && (
            <View style={styles.infoRow}>
              <MaterialIcons name="location-on" size={14} color={kineticTokens.colors['on-surface-variant']} />
              <Typography variant="body" style={styles.infoText}>
                {tournament.address}
              </Typography>
            </View>
          )}
          <View style={styles.infoRow}>
            <MaterialIcons name="payments" size={14} color={kineticTokens.colors['on-surface-variant']} />
            <Typography variant="body" style={styles.infoText}>
              {formatPrice(tournament.price)}
            </Typography>
          </View>
          <View style={styles.infoRow}>
            <MaterialIcons name="groups" size={14} color={kineticTokens.colors['on-surface-variant']} />
            <Typography variant="body" style={styles.infoText}>
              {tournament.participants.length} / {tournament.maxParticipants} participants
            </Typography>
          </View>
        </View>

        {error && (
          <View style={styles.errorBox}>
            <Typography variant="body" style={styles.errorText}>{error}</Typography>
          </View>
        )}

        {/* Tabs */}
        <View style={styles.tabBar}>
          {(['PARTICIPANTS', 'BRACKET', 'CLASSEMENT'] as ActiveTab[]).map(tab => (
            <TouchableOpacity
              key={tab}
              style={[styles.tab, activeTab === tab && styles.tabActive]}
              onPress={() => setActiveTab(tab)}
            >
              <Typography
                variant="label"
                style={[styles.tabText, activeTab === tab && styles.tabTextActive]}
              >
                {tab}
              </Typography>
            </TouchableOpacity>
          ))}
        </View>

        {/* Tab Content */}
        <View style={styles.tabContent}>
          {activeTab === 'PARTICIPANTS' && (
            <View style={styles.section}>
              {tournament.participants.length === 0 ? (
                <Typography variant="body" style={styles.emptyText}>
                  Aucun participant pour l'instant
                </Typography>
              ) : (
                tournament.participants.map((p, idx) => (
                  <View key={p.id} style={styles.participantRow}>
                    <Typography variant="label" style={styles.seedText}>
                      #{p.seed ?? idx + 1}
                    </Typography>
                    <Typography variant="body" style={styles.participantName}>
                      {participantName(p)}
                    </Typography>
                    {p.user.id === currentUserId && (
                      <View style={styles.meBadge}>
                        <Typography variant="label" style={{ color: '#000', fontSize: 9 }}>
                          MOI
                        </Typography>
                      </View>
                    )}
                  </View>
                ))
              )}
            </View>
          )}

          {activeTab === 'BRACKET' && (
            <View style={styles.section}>
              {bracket?.format === 'ROUND_ROBIN' ? (
                <Typography variant="body" style={styles.emptyText}>
                  Round Robin — consultez le classement pour voir les résultats.
                </Typography>
              ) : (
                bracket?.rounds.map(round => (
                  <View key={round.round} style={styles.roundSection}>
                    <Typography variant="label" style={styles.roundTitle}>
                      {bracket.format === 'GROUPS_THEN_FINAL' && round.round === 2
                        ? 'FINALE'
                        : `ROUND ${round.round}`}
                    </Typography>
                    {round.matches.map(m => (
                      <MatchCard key={m.id} match={m} />
                    ))}
                  </View>
                ))
              )}
            </View>
          )}

          {activeTab === 'CLASSEMENT' && (
            <View style={styles.section}>
              {tournament.ranking.length === 0 ? (
                <Typography variant="body" style={styles.emptyText}>
                  Classement disponible après le début des matchs
                </Typography>
              ) : (
                tournament.ranking.map((p, idx) => {
                  const hasStats = p.stats !== undefined;
                  return (
                    <View key={p.id} style={styles.rankRow}>
                      <Typography variant="label" style={styles.rankPos}>
                        {idx + 1}
                      </Typography>
                      <Typography variant="body" style={styles.rankName}>
                        {participantName(p)}
                      </Typography>
                      {hasStats && p.stats && (
                        <Typography variant="label" style={styles.rankStats}>
                          {p.stats.wins}V {p.stats.draws}N {p.stats.losses}D — {p.stats.points}pts
                        </Typography>
                      )}
                    </View>
                  );
                })
              )}
            </View>
          )}
        </View>

        <View style={{ height: 120 }} />
      </ScrollView>

      {/* Footer CTAs */}
      <View style={styles.footer}>
        {isCreator && tournament.status === 'DRAFT' && (
          <TouchableOpacity
            style={[styles.publishBtn, publishing && { opacity: 0.6 }]}
            onPress={() => void handlePublish()}
            disabled={publishing}
          >
            {publishing ? (
              <ActivityIndicator color="#000" size="small" />
            ) : (
              <Typography variant="label" style={styles.publishBtnText}>
                PUBLIER LE TOURNOI
              </Typography>
            )}
          </TouchableOpacity>
        )}

        <View style={styles.footerRow}>
          {canJoin && (
            <TouchableOpacity
              style={[styles.joinBtn, isParticipant && styles.leaveBtn, joining && { opacity: 0.6 }]}
              onPress={() => void handleJoin()}
              disabled={joining}
            >
              {joining ? (
                <ActivityIndicator color={isParticipant ? '#FF6B42' : '#000'} size="small" />
              ) : (
                <Typography
                  variant="label"
                  style={[styles.joinBtnText, isParticipant && { color: '#FF6B42' }]}
                >
                  {isParticipant ? 'SE DÉSISTER' : 'REJOINDRE'}
                </Typography>
              )}
            </TouchableOpacity>
          )}

          {hasOngoingMatch && (
            <TouchableOpacity
              style={styles.scoreBtn}
              onPress={() => router.push(`/tournaments/${tournament.id}/score` as never)}
            >
              <Typography variant="label" style={styles.scoreBtnText}>
                SAISIR SCORE
              </Typography>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F0F0F' },
  centered: { justifyContent: 'center', alignItems: 'center', gap: 12 },
  heroSection: { padding: 20, paddingTop: 56, gap: 8 },
  backBtn: { marginBottom: 8 },
  badges: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6 },
  sportBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: '#0072EE',
  },
  badgeText: { color: '#fff', fontSize: 10 },
  title: { color: kineticTokens.colors['on-surface'], fontSize: 24, fontWeight: '700', marginTop: 4 },
  formatLabel: { color: kineticTokens.colors['on-surface-variant'], fontSize: 14 },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  infoText: { color: kineticTokens.colors['on-surface-variant'], fontSize: 13 },
  tabBar: { flexDirection: 'row', borderBottomWidth: 1, borderColor: '#2C2C2E' },
  tab: { flex: 1, paddingVertical: 12, alignItems: 'center' },
  tabActive: { borderBottomWidth: 2, borderColor: kineticTokens.colors['primary-container'] },
  tabText: { color: kineticTokens.colors['on-surface-variant'], fontSize: 11, letterSpacing: 0.5 },
  tabTextActive: { color: kineticTokens.colors['primary-container'] },
  tabContent: { minHeight: 200 },
  section: { padding: 16, gap: 8 },
  participantRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#1C1C1E',
    borderRadius: 8,
    padding: 12,
  },
  seedText: { color: kineticTokens.colors['on-surface-variant'], width: 28, fontSize: 12 },
  participantName: { color: kineticTokens.colors['on-surface'], flex: 1 },
  meBadge: {
    backgroundColor: kineticTokens.colors['primary-container'],
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  roundSection: { gap: 8, marginBottom: 16 },
  roundTitle: {
    color: kineticTokens.colors['on-surface-variant'],
    fontSize: 11,
    letterSpacing: 1,
    marginBottom: 4,
  },
  matchCard: { backgroundColor: '#1C1C1E', borderRadius: 8, padding: 12, gap: 4 },
  matchRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  matchName: { color: kineticTokens.colors['on-surface'], flex: 1, fontSize: 13 },
  matchScore: {
    color: kineticTokens.colors['primary-container'],
    fontSize: 15,
    fontWeight: '700',
    minWidth: 48,
    textAlign: 'center',
  },
  matchStatus: { fontSize: 10, letterSpacing: 0.5 },
  rankRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#1C1C1E',
    borderRadius: 8,
    padding: 12,
  },
  rankPos: { color: kineticTokens.colors['primary-container'], width: 24, textAlign: 'center' },
  rankName: { color: kineticTokens.colors['on-surface'], flex: 1 },
  rankStats: { color: kineticTokens.colors['on-surface-variant'], fontSize: 11 },
  emptyText: { color: kineticTokens.colors['on-surface-variant'], textAlign: 'center', padding: 20 },
  errorBox: { backgroundColor: '#93000a33', margin: 16, borderRadius: 8, padding: 12 },
  errorText: { color: '#FF6B42', textAlign: 'center' },
  retryBtn: {
    backgroundColor: kineticTokens.colors['primary-container'],
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  retryText: { color: '#000', fontWeight: '700' },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#0F0F0F',
    padding: 16,
    paddingBottom: 32,
    gap: 8,
    borderTopWidth: 1,
    borderColor: '#2C2C2E',
  },
  footerRow: { flexDirection: 'row', gap: 10 },
  publishBtn: {
    backgroundColor: '#0072EE',
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
  },
  publishBtnText: { color: '#fff', fontWeight: '700' },
  joinBtn: {
    flex: 1,
    backgroundColor: kineticTokens.colors['primary-container'],
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
  },
  leaveBtn: { backgroundColor: 'transparent', borderWidth: 1, borderColor: '#FF6B42' },
  joinBtnText: { color: '#000', fontWeight: '700' },
  scoreBtn: {
    flex: 1,
    backgroundColor: '#0072EE',
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
  },
  scoreBtnText: { color: '#fff', fontWeight: '700' },
});
