import { useEffect, useState, useCallback, useRef } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
  Linking,
  Share,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Typography, kineticTokens } from '@pulsepass/ui';
import { MaterialIcons } from '@expo/vector-icons';
import { QrCode } from '../../../components/QrCode';
import { api } from '../../../lib/api';

const QR_REFRESH_S = 30;

interface PassData {
  qrPayload: string;
  expiresAt: string;
  registration: {
    id: string;
    status: string;
    bibNumber: string | null;
    waveGroup: string | null;
    checkedInAt: string | null;
  };
  event: {
    id: string;
    title: string;
    startAt: string;
    endAt: string;
    address: string;
    category: string;
    level: string;
    coverPhotoUrl: string | null;
  };
  holder: {
    id: string;
    firstName: string | null;
    lastName: string | null;
    email: string;
    avatarUrl: string | null;
  };
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function InfoRow({
  icon,
  label,
  value,
  accent,
}: {
  icon: string;
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <View style={styles.infoRow}>
      <MaterialIcons
        name={icon as never}
        size={16}
        color={kineticTokens.colors['primary-container']}
      />
      <View style={styles.infoContent}>
        <Typography variant="label" style={styles.infoLabel}>
          {label.toUpperCase()}
        </Typography>
        <Typography variant="body" style={[styles.infoValue, accent && styles.infoValueAccent]}>
          {value}
        </Typography>
      </View>
    </View>
  );
}

export default function PassScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [pass, setPass] = useState<PassData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [countdown, setCountdown] = useState(QR_REFRESH_S);
  const fetchedAtRef = useRef<number>(0);

  const fetchPass = useCallback(
    async (isRefresh = false) => {
      if (!id) return;
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);
      try {
        const data = (await api.get(`/events/${id}/my-pass`)) as PassData;
        setPass(data);
        fetchedAtRef.current = Date.now();
        setCountdown(QR_REFRESH_S);
      } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : 'Erreur lors du chargement du pass.';
        setError(msg);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [id]
  );

  useEffect(() => {
    fetchPass();
  }, [fetchPass]);

  // Tick countdown and auto-refresh every QR_REFRESH_S seconds
  useEffect(() => {
    const tick = setInterval(() => {
      const elapsed = Math.floor((Date.now() - fetchedAtRef.current) / 1000);
      const remaining = Math.max(0, QR_REFRESH_S - elapsed);
      setCountdown(remaining);
      if (remaining === 0) fetchPass(true);
    }, 1000);
    return () => clearInterval(tick);
  }, [fetchPass]);

  const handleShare = async () => {
    if (!pass) return;
    try {
      await Share.share({
        message: `Mon billet pour ${pass.event.title}\n${formatDate(pass.event.startAt)}\n${pass.event.address}`,
      });
    } catch {}
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={kineticTokens.colors['primary-container']} />
      </View>
    );
  }

  if (error || !pass) {
    return (
      <View style={styles.centered}>
        <MaterialIcons name="error-outline" size={48} color={kineticTokens.colors.error} />
        <Typography variant="body" style={styles.errorText}>
          {error ?? 'Pass introuvable.'}
        </Typography>
        <Typography variant="label" style={styles.errorSub}>
          Votre inscription doit être confirmée pour accéder au pass.
        </Typography>
        <TouchableOpacity style={styles.retryBtn} onPress={() => fetchPass()}>
          <Typography variant="label" style={styles.retryText}>
            RÉESSAYER
          </Typography>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => router.back()} style={{ marginTop: 8 }}>
          <Typography variant="label" style={styles.backLink}>
            RETOUR
          </Typography>
        </TouchableOpacity>
      </View>
    );
  }

  const holderName =
    [pass.holder.firstName, pass.holder.lastName].filter(Boolean).join(' ') || pass.holder.email;
  const isCheckedIn = Boolean(pass.registration.checkedInAt);

  const countdownColor =
    countdown <= 5
      ? kineticTokens.colors.error
      : countdown <= 15
        ? '#ffaa00'
        : kineticTokens.colors['primary-container'];

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.headerBack} onPress={() => router.back()}>
          <MaterialIcons name="arrow-back" size={22} color={kineticTokens.colors['on-surface']} />
        </TouchableOpacity>
        <Typography variant="label" style={styles.headerTitle}>
          MON BILLET
        </Typography>
        <TouchableOpacity style={styles.shareBtn} onPress={handleShare}>
          <MaterialIcons name="share" size={20} color={kineticTokens.colors['on-surface']} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Pass card */}
        <View style={styles.passCard}>
          <View style={styles.passCardHeader}>
            <Typography variant="label" style={styles.passEventLabel} numberOfLines={1}>
              {pass.event.title.toUpperCase()}
            </Typography>
            <View style={[styles.statusChip, isCheckedIn && styles.statusChipCheckedIn]}>
              <MaterialIcons
                name={isCheckedIn ? 'check-circle' : 'qr-code'}
                size={10}
                color={isCheckedIn ? '#000' : kineticTokens.colors['on-surface']}
              />
              <Typography
                variant="label"
                style={[styles.statusText, isCheckedIn && { color: '#000' }]}
              >
                {isCheckedIn ? 'SCANNÉ' : 'VALIDE'}
              </Typography>
            </View>
          </View>

          {/* QR */}
          <View style={styles.qrWrapper}>
            {refreshing ? (
              <View style={styles.refreshingOverlay}>
                <ActivityIndicator size="large" color={kineticTokens.colors['primary-container']} />
                <Typography variant="label" style={styles.refreshingText}>
                  RENOUVELLEMENT…
                </Typography>
              </View>
            ) : (
              <QrCode value={pass.qrPayload} size={200} />
            )}
          </View>

          {/* Countdown */}
          <View style={styles.countdownRow}>
            <MaterialIcons name="timer" size={12} color={countdownColor} />
            <Typography variant="label" style={[styles.countdownText, { color: countdownColor }]}>
              Renouvellement dans {countdown}s
            </Typography>
            <TouchableOpacity onPress={() => fetchPass(true)} disabled={refreshing}>
              <MaterialIcons
                name="refresh"
                size={14}
                color={kineticTokens.colors['on-surface-variant']}
              />
            </TouchableOpacity>
          </View>
        </View>

        {/* Holder */}
        <View style={styles.section}>
          <Typography variant="label" style={styles.sectionTitle}>
            TITULAIRE
          </Typography>
          <View style={styles.holderCard}>
            <View style={styles.holderAvatar}>
              <MaterialIcons
                name="person"
                size={24}
                color={kineticTokens.colors['on-surface-variant']}
              />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Typography variant="title" style={styles.holderName}>
                {holderName}
              </Typography>
              <Typography variant="body" style={styles.holderEmail}>
                {pass.holder.email}
              </Typography>
            </View>
          </View>
        </View>

        {/* Details */}
        <View style={styles.section}>
          <Typography variant="label" style={styles.sectionTitle}>
            DÉTAILS
          </Typography>
          <View style={styles.infoCard}>
            {pass.registration.bibNumber && (
              <InfoRow icon="tag" label="Dossard" value={`#${pass.registration.bibNumber}`} accent />
            )}
            {pass.registration.waveGroup && (
              <InfoRow icon="groups" label="Vague de départ" value={pass.registration.waveGroup} />
            )}
            <InfoRow icon="event" label="Date" value={formatDate(pass.event.startAt)} />
            <InfoRow icon="location-on" label="Lieu" value={pass.event.address} />
            {isCheckedIn && pass.registration.checkedInAt && (
              <InfoRow
                icon="check-circle"
                label="Check-in effectué"
                value={new Date(pass.registration.checkedInAt).toLocaleTimeString('fr-FR', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
                accent
              />
            )}
          </View>
        </View>

        {/* Wallet buttons */}
        {!isCheckedIn && (
          <View style={styles.section}>
            <Typography variant="label" style={styles.sectionTitle}>
              AJOUTER AU PORTEFEUILLE
            </Typography>
            <View style={styles.walletRow}>
              {Platform.OS === 'ios' && (
                <TouchableOpacity
                  style={styles.walletBtn}
                  onPress={() => Linking.openURL(`pulsepass://events/${id}/my-pass/apple-wallet`)}
                >
                  <MaterialIcons name="apple" size={18} color="#fff" />
                  <Typography variant="label" style={styles.walletBtnText}>
                    Apple Wallet
                  </Typography>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                style={[styles.walletBtn, styles.walletBtnGoogle]}
                onPress={() => Linking.openURL(`pulsepass://events/${id}/my-pass/google-wallet`)}
              >
                <MaterialIcons name="account-balance-wallet" size={18} color="#fff" />
                <Typography variant="label" style={styles.walletBtnText}>
                  Google Wallet
                </Typography>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Tip */}
        <View style={styles.tipBox}>
          <MaterialIcons
            name="lightbulb-outline"
            size={14}
            color={kineticTokens.colors['primary-container']}
          />
          <Typography variant="body" style={styles.tipText}>
            Le QR code se renouvelle toutes les {QR_REFRESH_S} secondes. Présentez-le à l'entrée
            et augmentez la luminosité de votre écran pour faciliter le scan.
          </Typography>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: kineticTokens.colors.background },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    gap: 12,
    backgroundColor: kineticTokens.colors.background,
  },
  errorText: { color: kineticTokens.colors['on-surface-variant'], textAlign: 'center', fontSize: 14 },
  errorSub: { color: kineticTokens.colors['on-surface-variant'], textAlign: 'center', fontSize: 10, letterSpacing: 0.5 },
  retryBtn: { marginTop: 8, paddingHorizontal: 20, paddingVertical: 10, borderRadius: 8, backgroundColor: kineticTokens.colors['primary-container'] },
  retryText: { color: '#000', fontWeight: '800', fontSize: 11, letterSpacing: 0.8 },
  backLink: { color: kineticTokens.colors['on-surface-variant'], fontSize: 11, letterSpacing: 0.5 },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'ios' ? 56 : 20,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: kineticTokens.colors['surface-container-high'],
  },
  headerBack: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { color: kineticTokens.colors['on-surface'], fontSize: 13, fontWeight: '800', letterSpacing: 1.5 },
  shareBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },

  scroll: { padding: 20, gap: 20 },

  passCard: {
    backgroundColor: kineticTokens.colors['surface-container'],
    borderRadius: 16,
    borderWidth: 1,
    borderColor: kineticTokens.colors['surface-container-high'],
    overflow: 'hidden',
  },
  passCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    backgroundColor: kineticTokens.colors['surface-container-high'],
    gap: 8,
  },
  passEventLabel: { flex: 1, color: kineticTokens.colors['on-surface'], fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  statusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 9999,
    backgroundColor: kineticTokens.colors['surface-container'],
    borderWidth: 1,
    borderColor: kineticTokens.colors['surface-container-high'],
  },
  statusChipCheckedIn: { backgroundColor: kineticTokens.colors['primary-container'], borderColor: kineticTokens.colors['primary-container'] },
  statusText: { color: kineticTokens.colors['on-surface'], fontSize: 8, fontWeight: '800', letterSpacing: 0.8 },

  qrWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
    minHeight: 256,
    backgroundColor: '#fff',
  },
  refreshingOverlay: { alignItems: 'center', gap: 12 },
  refreshingText: { color: '#888', fontSize: 10, letterSpacing: 0.8 },

  countdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: kineticTokens.colors['surface-container-high'],
  },
  countdownText: { fontSize: 10, letterSpacing: 0.5 },

  section: { gap: 8 },
  sectionTitle: { color: kineticTokens.colors['on-surface-variant'], fontSize: 9, fontWeight: '800', letterSpacing: 1.2 },

  holderCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: kineticTokens.colors['surface-container'],
    borderRadius: 8,
    borderWidth: 1,
    borderColor: kineticTokens.colors['surface-container-high'],
    padding: 14,
  },
  holderAvatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: kineticTokens.colors['surface-container-high'], alignItems: 'center', justifyContent: 'center' },
  holderName: { color: kineticTokens.colors['on-surface'], fontSize: 15, fontWeight: '700' },
  holderEmail: { color: kineticTokens.colors['on-surface-variant'], fontSize: 12 },

  infoCard: {
    backgroundColor: kineticTokens.colors['surface-container'],
    borderRadius: 8,
    borderWidth: 1,
    borderColor: kineticTokens.colors['surface-container-high'],
    padding: 14,
    gap: 14,
  },
  infoRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  infoContent: { flex: 1, gap: 2 },
  infoLabel: { color: kineticTokens.colors['on-surface-variant'], fontSize: 9, letterSpacing: 0.8 },
  infoValue: { color: kineticTokens.colors['on-surface'], fontSize: 14, fontWeight: '500' },
  infoValueAccent: { color: kineticTokens.colors['primary-container'], fontWeight: '700' },

  walletRow: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  walletBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: '#1a1a1a',
    borderWidth: 1,
    borderColor: '#333',
    minWidth: 140,
  },
  walletBtnGoogle: { backgroundColor: '#1558d6' },
  walletBtnText: { color: '#fff', fontSize: 11, fontWeight: '700', letterSpacing: 0.3 },

  tipBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: 'rgba(195,244,0,0.06)',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(195,244,0,0.15)',
  },
  tipText: { flex: 1, color: kineticTokens.colors['on-surface-variant'], fontSize: 12, lineHeight: 18 },
});
