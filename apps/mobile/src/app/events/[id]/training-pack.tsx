import { useState, useCallback, useEffect } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Typography, kineticTokens } from '@pulsepass/ui';
import { MaterialIcons } from '@expo/vector-icons';
import { api } from '../../../lib/api';

type SessionStatus = 'PENDING' | 'COMPLETED' | 'SKIPPED';
type PackStatus = 'ACTIVE' | 'COMPLETED' | 'CANCELLED';

interface TrainingSession {
  id: string;
  weekNumber: number;
  activity: string;
  facilityName: string | null;
  suggestedSlot: string | null;
  status: SessionStatus;
  completedAt: string | null;
}

interface TrainingPack {
  id: string;
  status: PackStatus;
  completionPct: number;
  sessions: TrainingSession[];
}

const STATUS_COLORS: Record<SessionStatus, string> = {
  PENDING: '#444',
  COMPLETED: '#297E2D',
  SKIPPED: '#666',
};

const STATUS_LABELS: Record<SessionStatus, string> = {
  PENDING: 'À faire',
  COMPLETED: 'Complété',
  SKIPPED: 'Passé',
};

function formatSlot(iso: string | null) {
  if (!iso) return null;
  return new Date(iso).toLocaleDateString('fr-FR', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function SessionCard({
  session,
  onComplete,
}: {
  session: TrainingSession;
  onComplete: (id: string) => void;
}) {
  return (
    <TouchableOpacity
      style={styles.sessionCard}
      onPress={() => session.status === 'PENDING' && onComplete(session.id)}
      activeOpacity={session.status === 'PENDING' ? 0.75 : 1}
    >
      <View style={styles.sessionWeekBadge}>
        <Typography variant="label" style={styles.sessionWeekText}>
          S{session.weekNumber}
        </Typography>
      </View>
      <View style={styles.sessionInfo}>
        <Typography variant="body" style={styles.sessionActivity}>
          {session.activity}
        </Typography>
        {session.facilityName && (
          <View style={styles.sessionMeta}>
            <MaterialIcons name="place" size={12} color={kineticTokens.colors['on-surface-variant']} />
            <Typography variant="label" style={styles.sessionMetaText}>
              {session.facilityName}
            </Typography>
          </View>
        )}
        {session.suggestedSlot && (
          <View style={styles.sessionMeta}>
            <MaterialIcons name="schedule" size={12} color={kineticTokens.colors['on-surface-variant']} />
            <Typography variant="label" style={styles.sessionMetaText}>
              {formatSlot(session.suggestedSlot)}
            </Typography>
          </View>
        )}
      </View>
      <View style={[styles.statusChip, { backgroundColor: STATUS_COLORS[session.status] + '33' }]}>
        <Typography variant="label" style={[styles.statusChipText, { color: STATUS_COLORS[session.status] }]}>
          {STATUS_LABELS[session.status].toUpperCase()}
        </Typography>
      </View>
    </TouchableOpacity>
  );
}

export default function TrainingPackScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [pack, setPack] = useState<TrainingPack | null>(null);
  const [loading, setLoading] = useState(true);
  const [subscribing, setSubscribing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notSubscribed, setNotSubscribed] = useState(false);
  const [confirmSessionId, setConfirmSessionId] = useState<string | null>(null);
  const [completing, setCompleting] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    setNotSubscribed(false);
    try {
      const data = (await api.get(`/events/${id}/training-pack`)) as TrainingPack;
      setPack(data);
    } catch (e) {
      if (e instanceof Error && (e as { status?: number }).status === 404) {
        setNotSubscribed(true);
      } else {
        setError(e instanceof Error ? e.message : 'Erreur de chargement');
      }
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleSubscribe() {
    if (!id) return;
    setSubscribing(true);
    setError(null);
    try {
      await api.post(`/events/${id}/training-pack/subscribe`);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur');
      setSubscribing(false);
    }
  }

  async function handleComplete(sessionId: string) {
    if (!id) return;
    setCompleting(true);
    try {
      await api.post(`/events/${id}/training-pack/sessions/${sessionId}/complete`);
      setConfirmSessionId(null);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur');
    } finally {
      setCompleting(false);
    }
  }

  if (loading) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator color={kineticTokens.colors['primary-container']} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <MaterialIcons name="arrow-back" size={24} color={kineticTokens.colors['on-surface']} />
        </TouchableOpacity>
        <Typography variant="headline" style={styles.headerTitle}>
          Pack Entraînement
        </Typography>
      </View>

      {error && (
        <View style={styles.errorBox}>
          <Typography variant="body" style={styles.errorText}>{error}</Typography>
        </View>
      )}

      {notSubscribed ? (
        <View style={styles.subscribeContainer}>
          <MaterialIcons name="fitness-center" size={64} color={kineticTokens.colors['primary-container']} />
          <Typography variant="headline" style={styles.subscribeTitle}>
            Préparez-vous !
          </Typography>
          <Typography variant="body" style={styles.subscribeDescription}>
            Souscrivez à un programme de préparation personnalisé sur 8 semaines, avec des séances adaptées reliées aux salles PulsePass partenaires.
          </Typography>
          <View style={styles.featureList}>
            {['8 séances hebdomadaires progressives', 'Salles PulsePass recommandées', 'Badge « Bien Préparé » à débloquer'].map(f => (
              <View key={f} style={styles.featureRow}>
                <MaterialIcons name="check-circle" size={16} color="#297E2D" />
                <Typography variant="body" style={styles.featureText}>{f}</Typography>
              </View>
            ))}
          </View>
          <TouchableOpacity
            style={[styles.subscribeBtn, subscribing && { opacity: 0.6 }]}
            onPress={() => void handleSubscribe()}
            disabled={subscribing}
          >
            {subscribing ? (
              <ActivityIndicator color="#000" />
            ) : (
              <Typography variant="label" style={styles.subscribeBtnText}>
                SOUSCRIRE AU PACK
              </Typography>
            )}
          </TouchableOpacity>
        </View>
      ) : pack ? (
        <>
          {/* Progress bar */}
          <View style={styles.progressSection}>
            <View style={styles.progressHeader}>
              <Typography variant="body" style={styles.progressLabel}>
                {pack.sessions.filter(s => s.status === 'COMPLETED').length} / {pack.sessions.length} séances complétées
              </Typography>
              <Typography variant="label" style={styles.progressPct}>
                {pack.completionPct}%
              </Typography>
            </View>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${pack.completionPct}%` }]} />
            </View>
            {pack.completionPct >= 80 && (
              <View style={styles.badgeUnlocked}>
                <MaterialIcons name="emoji-events" size={16} color="#FFD700" />
                <Typography variant="label" style={styles.badgeUnlockedText}>
                  Badge « Bien Préparé » débloqué !
                </Typography>
              </View>
            )}
          </View>

          <FlatList
            data={pack.sessions}
            keyExtractor={s => s.id}
            renderItem={({ item }) => (
              <SessionCard
                session={item}
                onComplete={sessionId => setConfirmSessionId(sessionId)}
              />
            )}
            contentContainerStyle={styles.sessionList}
            ListFooterComponent={
              <View style={styles.badgeTeaser}>
                <MaterialIcons name="emoji-events" size={24} color={kineticTokens.colors['on-surface-variant']} />
                <Typography variant="body" style={styles.badgeTeaserText}>
                  Complétez 80% des séances pour débloquer le badge Bien Préparé 🏅
                </Typography>
              </View>
            }
          />
        </>
      ) : null}

      {/* Confirm session complete modal */}
      <Modal visible={!!confirmSessionId} transparent animationType="fade" onRequestClose={() => setConfirmSessionId(null)}>
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setConfirmSessionId(null)}>
          <View style={styles.confirmSheet}>
            <MaterialIcons name="check-circle" size={40} color="#297E2D" />
            <Typography variant="title" style={styles.confirmTitle}>
              Marquer comme complété ?
            </Typography>
            <Typography variant="body" style={styles.confirmDesc}>
              Confirmez que vous avez réalisé cette séance d'entraînement.
            </Typography>
            <View style={styles.confirmBtns}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setConfirmSessionId(null)}
              >
                <Typography variant="label" style={styles.cancelBtnText}>ANNULER</Typography>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.confirmBtn, completing && { opacity: 0.6 }]}
                onPress={() => confirmSessionId && void handleComplete(confirmSessionId)}
                disabled={completing}
              >
                {completing ? (
                  <ActivityIndicator color="#000" size="small" />
                ) : (
                  <Typography variant="label" style={styles.confirmBtnText}>CONFIRMER</Typography>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F0F0F' },
  centered: { justifyContent: 'center', alignItems: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 56,
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 12,
  },
  backBtn: { padding: 4 },
  headerTitle: { color: kineticTokens.colors['on-surface'], fontSize: 20, fontWeight: '700' },
  errorBox: { backgroundColor: '#93000a33', margin: 16, borderRadius: 8, padding: 12 },
  errorText: { color: '#FF6B42', textAlign: 'center' },
  subscribeContainer: {
    flex: 1,
    alignItems: 'center',
    padding: 24,
    gap: 16,
  },
  subscribeTitle: { color: kineticTokens.colors['on-surface'], fontSize: 24, fontWeight: '700', textAlign: 'center' },
  subscribeDescription: {
    color: kineticTokens.colors['on-surface-variant'],
    textAlign: 'center',
    fontSize: 15,
    lineHeight: 22,
  },
  featureList: { alignSelf: 'stretch', gap: 10, marginTop: 8 },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  featureText: { color: kineticTokens.colors['on-surface'], fontSize: 14 },
  subscribeBtn: {
    backgroundColor: kineticTokens.colors['primary-container'],
    borderRadius: 14,
    paddingHorizontal: 32,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 16,
    alignSelf: 'stretch',
  },
  subscribeBtnText: { color: '#000', fontWeight: '700', fontSize: 14 },
  progressSection: { padding: 16, gap: 8 },
  progressHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  progressLabel: { color: kineticTokens.colors['on-surface'], fontSize: 14 },
  progressPct: { color: kineticTokens.colors['primary-container'], fontSize: 14, fontWeight: '700' },
  progressTrack: {
    height: 8,
    backgroundColor: '#2C2C2E',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: kineticTokens.colors['primary-container'],
    borderRadius: 4,
  },
  badgeUnlocked: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  badgeUnlockedText: { color: '#FFD700', fontSize: 12 },
  sessionList: { padding: 16, gap: 10 },
  sessionCard: {
    backgroundColor: '#1C1C1E',
    borderRadius: 12,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  sessionWeekBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#2C2C2E',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sessionWeekText: { color: kineticTokens.colors['primary-container'], fontWeight: '700', fontSize: 12 },
  sessionInfo: { flex: 1, gap: 4 },
  sessionActivity: { color: kineticTokens.colors['on-surface'], fontSize: 14, fontWeight: '500' },
  sessionMeta: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  sessionMetaText: { color: kineticTokens.colors['on-surface-variant'], fontSize: 11 },
  statusChip: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  statusChipText: { fontSize: 10, fontWeight: '600' },
  badgeTeaser: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#1C1C1E',
    borderRadius: 12,
    padding: 14,
    marginTop: 8,
  },
  badgeTeaserText: { color: kineticTokens.colors['on-surface-variant'], fontSize: 13, flex: 1 },
  modalOverlay: { flex: 1, backgroundColor: '#00000099', justifyContent: 'center', alignItems: 'center', padding: 24 },
  confirmSheet: {
    backgroundColor: '#1C1C1E',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    gap: 12,
    width: '100%',
  },
  confirmTitle: { color: kineticTokens.colors['on-surface'], fontSize: 18, fontWeight: '600' },
  confirmDesc: { color: kineticTokens.colors['on-surface-variant'], textAlign: 'center', fontSize: 14 },
  confirmBtns: { flexDirection: 'row', gap: 12, marginTop: 8, width: '100%' },
  cancelBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#444',
    borderRadius: 10,
    padding: 14,
    alignItems: 'center',
  },
  cancelBtnText: { color: kineticTokens.colors['on-surface'], fontWeight: '600' },
  confirmBtn: {
    flex: 1,
    backgroundColor: '#297E2D',
    borderRadius: 10,
    padding: 14,
    alignItems: 'center',
  },
  confirmBtnText: { color: '#fff', fontWeight: '700' },
});
