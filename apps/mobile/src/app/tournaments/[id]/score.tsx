import { useState, useCallback, useEffect } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Typography, kineticTokens } from '@pulsepass/ui';
import { MaterialIcons } from '@expo/vector-icons';
import { api } from '../../../lib/api';
import { getAccessToken } from '../../../lib/secureStorage';

interface Participant {
  id: string;
  user: { id: string; firstName: string | null; lastName: string | null };
}

interface Match {
  id: string;
  round: number;
  position: number;
  status: 'SCHEDULED' | 'COMPLETED' | 'DISPUTED' | 'CANCELLED';
  homeScore: number | null;
  awayScore: number | null;
  validatedByHome: boolean;
  validatedByAway: boolean;
  homeParticipant?: Participant | null;
  awayParticipant?: Participant | null;
}

interface Tournament {
  id: string;
  name: string;
  matches: Match[];
}

function participantName(p: Participant | null | undefined) {
  if (!p) return 'BYE';
  const fn = p.user.firstName ?? '';
  const ln = p.user.lastName ?? '';
  return `${fn} ${ln}`.trim() || 'Participant';
}

interface ScoreState {
  myScore: string;
  opponentScore: string;
  submitting: boolean;
  error: string | null;
}

function MatchScoreCard({
  match,
  isHome,
  tournamentId,
  onScoreSubmitted,
}: {
  match: Match;
  isHome: boolean;
  tournamentId: string;
  onScoreSubmitted: () => void;
}) {
  const [scores, setScores] = useState<ScoreState>({
    myScore: '',
    opponentScore: '',
    submitting: false,
    error: null,
  });

  const opponent = isHome ? match.awayParticipant : match.homeParticipant;
  const alreadyValidated = isHome ? match.validatedByHome : match.validatedByAway;

  async function submit() {
    const myVal = parseInt(scores.myScore, 10);
    const oppVal = parseInt(scores.opponentScore, 10);
    if (isNaN(myVal) || isNaN(oppVal) || myVal < 0 || oppVal < 0) {
      setScores(s => ({ ...s, error: 'Scores invalides.' }));
      return;
    }

    setScores(s => ({ ...s, submitting: true, error: null }));
    try {
      await api.post(`/tournaments/${tournamentId}/matches/${match.id}/score`, {
        homeScore: myVal,
        awayScore: oppVal,
      });
      onScoreSubmitted();
    } catch (e) {
      setScores(s => ({
        ...s,
        error: e instanceof Error ? e.message : 'Erreur',
        submitting: false,
      }));
    }
  }

  return (
    <View style={styles.matchCard}>
      <View style={styles.matchHeader}>
        <Typography variant="label" style={styles.roundLabel}>
          ROUND {match.round} — MATCH {match.position}
        </Typography>
        {match.status === 'DISPUTED' && (
          <View style={styles.disputeBadge}>
            <Typography variant="label" style={styles.disputeText}>
              LITIGE
            </Typography>
          </View>
        )}
      </View>

      <Typography variant="body" style={styles.opponentName}>
        vs {participantName(opponent)}
      </Typography>

      {match.status === 'DISPUTED' ? (
        <View style={styles.disputeInfo}>
          <MaterialIcons name="warning" size={18} color="#FF6B42" />
          <Typography variant="body" style={styles.disputeInfoText}>
            Désaccord sur le score — Contactez l'organisateur
          </Typography>
        </View>
      ) : alreadyValidated ? (
        <View style={styles.waitingRow}>
          <MaterialIcons name="hourglass-top" size={18} color={kineticTokens.colors['on-surface-variant']} />
          <Typography variant="body" style={styles.waitingText}>
            En attente de validation de l'adversaire
          </Typography>
        </View>
      ) : (
        <View style={styles.inputSection}>
          {scores.error && (
            <Typography variant="label" style={styles.errorText}>
              {scores.error}
            </Typography>
          )}
          <View style={styles.scoreRow}>
            <View style={styles.scoreInputWrapper}>
              <Typography variant="label" style={styles.scoreLabel}>
                MON SCORE
              </Typography>
              <TextInput
                style={styles.scoreInput}
                value={scores.myScore}
                onChangeText={v => setScores(s => ({ ...s, myScore: v }))}
                keyboardType="number-pad"
                placeholder="0"
                placeholderTextColor={kineticTokens.colors['on-surface-variant']}
              />
            </View>
            <Typography variant="headline" style={styles.scoreSep}>:</Typography>
            <View style={styles.scoreInputWrapper}>
              <Typography variant="label" style={styles.scoreLabel}>
                ADVERSAIRE
              </Typography>
              <TextInput
                style={styles.scoreInput}
                value={scores.opponentScore}
                onChangeText={v => setScores(s => ({ ...s, opponentScore: v }))}
                keyboardType="number-pad"
                placeholder="0"
                placeholderTextColor={kineticTokens.colors['on-surface-variant']}
              />
            </View>
          </View>

          <TouchableOpacity
            style={[styles.submitBtn, scores.submitting && { opacity: 0.6 }]}
            onPress={() => void submit()}
            disabled={scores.submitting}
          >
            {scores.submitting ? (
              <ActivityIndicator color="#000" size="small" />
            ) : (
              <Typography variant="label" style={styles.submitText}>
                SOUMETTRE LE SCORE
              </Typography>
            )}
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

export default function MatchScoreScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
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
      const t = (await api.get(`/tournaments/${id}`)) as Tournament;
      setTournament(t);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur de chargement');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  const myMatches = tournament?.matches.filter(m => {
    if (!currentUserId) return false;
    const isHome = m.homeParticipant?.user.id === currentUserId;
    const isAway = m.awayParticipant?.user.id === currentUserId;
    return (isHome || isAway) && (m.status === 'SCHEDULED' || m.status === 'DISPUTED');
  }) ?? [];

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
          {error ?? 'Erreur'}
        </Typography>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <MaterialIcons name="arrow-back" size={24} color={kineticTokens.colors['on-surface']} />
        </TouchableOpacity>
        <Typography variant="title" style={styles.headerTitle}>
          Saisie des scores
        </Typography>
      </View>

      <FlatList
        data={myMatches}
        keyExtractor={m => m.id}
        renderItem={({ item }) => (
          <MatchScoreCard
            match={item}
            isHome={item.homeParticipant?.user.id === currentUserId}
            tournamentId={tournament.id}
            onScoreSubmitted={() => void load()}
          />
        )}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.centered}>
            <MaterialIcons name="check-circle" size={48} color="#297E2D" />
            <Typography variant="body" style={styles.emptyText}>
              Aucun match en attente de score
            </Typography>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F0F0F' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 56,
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 12,
  },
  backBtn: { padding: 4 },
  headerTitle: { color: kineticTokens.colors['on-surface'], fontSize: 18, fontWeight: '600' },
  list: { padding: 16, gap: 12 },
  matchCard: { backgroundColor: '#1C1C1E', borderRadius: 12, padding: 16, gap: 12 },
  matchHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  roundLabel: { color: kineticTokens.colors['on-surface-variant'], fontSize: 10, letterSpacing: 0.8 },
  disputeBadge: {
    backgroundColor: '#FF6B42',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  disputeText: { color: '#fff', fontSize: 9 },
  opponentName: { color: kineticTokens.colors['on-surface'], fontSize: 16, fontWeight: '600' },
  disputeInfo: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  disputeInfoText: { color: '#FF6B42', fontSize: 13, flex: 1 },
  waitingRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  waitingText: { color: kineticTokens.colors['on-surface-variant'], fontSize: 13 },
  inputSection: { gap: 12 },
  errorText: { color: '#FF6B42', fontSize: 12 },
  scoreRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  scoreInputWrapper: { flex: 1, alignItems: 'center', gap: 6 },
  scoreLabel: { color: kineticTokens.colors['on-surface-variant'], fontSize: 10, letterSpacing: 0.5 },
  scoreInput: {
    backgroundColor: '#2C2C2E',
    borderRadius: 8,
    padding: 14,
    color: kineticTokens.colors['on-surface'],
    fontSize: 28,
    fontWeight: '700',
    textAlign: 'center',
    width: '100%',
  },
  scoreSep: { color: kineticTokens.colors['on-surface-variant'], fontSize: 28 },
  submitBtn: {
    backgroundColor: kineticTokens.colors['primary-container'],
    borderRadius: 10,
    padding: 14,
    alignItems: 'center',
  },
  submitText: { color: '#000', fontWeight: '700' },
  emptyText: { color: kineticTokens.colors['on-surface-variant'], textAlign: 'center', marginTop: 8 },
});
