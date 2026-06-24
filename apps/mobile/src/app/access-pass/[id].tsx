import { useEffect, useState, useCallback, useRef } from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { View, StyleSheet, ScrollView, AppState, Animated } from 'react-native';
import { Typography, Button, Card, kineticTokens } from '@pulsepass/ui';
import { generateAccessPass, getBookings, type AccessPass, type Booking } from '../../lib/auth';
import { QrCode } from '../../components/QrCode';
import { isNfcSupported, writePassToNfcTag, cancelNfc } from '../../lib/nfc';

const REFRESH_INTERVAL_MS = 15_000;

function formatDate(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
}

function formatTime(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}

type NfcState = 'idle' | 'writing' | 'success' | 'error' | 'unsupported';

export default function AccessPassScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [pass, setPass] = useState<AccessPass | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(15);
  const [isOffline, setIsOffline] = useState(false);
  const [nfcState, setNfcState] = useState<NfcState>('idle');
  const [nfcSupported, setNfcSupported] = useState<boolean | null>(null);
  const nfcPulse = useRef(new Animated.Value(1)).current;
  const appState = useRef(AppState.currentState);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const passRef = useRef<AccessPass | null>(null);

  // Check NFC availability once
  useEffect(() => {
    isNfcSupported().then(setNfcSupported);
  }, []);

  // Pulsing animation while writing
  useEffect(() => {
    if (nfcState !== 'writing') {
      nfcPulse.setValue(1);
      return;
    }
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(nfcPulse, { toValue: 1.15, duration: 700, useNativeDriver: true }),
        Animated.timing(nfcPulse, { toValue: 1, duration: 700, useNativeDriver: true }),
      ])
    );
    anim.start();
    return () => anim.stop();
  }, [nfcState, nfcPulse]);

  async function handleNfcWrite() {
    if (!pass) return;
    setNfcState('writing');
    const passString = `${pass.payload}|${pass.signature}`;
    const ok = await writePassToNfcTag(passString);
    setNfcState(ok ? 'success' : 'error');
    if (ok) {
      setTimeout(() => setNfcState('idle'), 3000);
    }
  }

  function cancelNfcWrite() {
    cancelNfc();
    setNfcState('idle');
  }

  const loadBooking = useCallback(async () => {
    try {
      const bookings = await getBookings();
      const found = bookings.find(b => b.id === id);
      if (found) {
        setBooking(found);
      }
    } catch {
      // keep existing booking if any
    }
  }, [id]);

  const fetchPass = useCallback(async () => {
    if (!id) return;

    try {
      setIsOffline(false);
      const fresh = await generateAccessPass(id);
      passRef.current = fresh;
      setPass(fresh);
      setError(null);

      const expiry = new Date(fresh.expiresAt).getTime();
      const remaining = Math.max(0, Math.ceil((expiry - Date.now()) / 1000));
      setSecondsLeft(remaining);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Impossible de générer le pass.';
      setError(message);

      if (passRef.current) {
        setIsOffline(true);
        const expiry = new Date(passRef.current.expiresAt).getTime();
        const remaining = Math.max(0, Math.ceil((expiry - Date.now()) / 1000));
        setSecondsLeft(remaining);
      }
    }
  }, [id]);

  useEffect(() => {
    async function init() {
      setIsLoading(true);
      await loadBooking();
      await fetchPass();
      setIsLoading(false);
    }

    init();
  }, [loadBooking, fetchPass]);

  useEffect(() => {
    intervalRef.current = setInterval(() => {
      fetchPass();
    }, REFRESH_INTERVAL_MS);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [fetchPass]);

  useEffect(() => {
    countdownRef.current = setInterval(() => {
      setSecondsLeft(prev => {
        if (prev <= 1) {
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (countdownRef.current) {
        clearInterval(countdownRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', nextAppState => {
      if (appState.current.match(/inactive|background/) && nextAppState === 'active') {
        fetchPass();
      }
      appState.current = nextAppState;
    });

    return () => {
      subscription.remove();
    };
  }, [fetchPass]);

  if (isLoading) {
    return (
      <View style={styles.container}>
        <Typography variant="caption">Chargement du pass...</Typography>
      </View>
    );
  }

  if (error && !pass) {
    return (
      <View style={styles.container}>
        <Typography variant="caption" color={kineticTokens.colors.error}>
          {error}
        </Typography>
        <Button title="Réessayer" onPress={fetchPass} />
        <Button title="Retour" onPress={() => router.back()} variant="ghost" />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Typography variant="headline" style={styles.title}>
        Pass d'accès
      </Typography>

      {booking && (
        <Card style={styles.summaryCard}>
          <Typography variant="title">{booking.slot.activityType}</Typography>
          <Typography variant="body">{formatDate(booking.slot.startAt)}</Typography>
          <Typography variant="body">
            {formatTime(booking.slot.startAt)} - {formatTime(booking.slot.endAt)}
          </Typography>
          <Typography variant="caption" color={kineticTokens.colors['on-surface-variant']}>
            {booking.slot.facility.name}
          </Typography>
        </Card>
      )}

      {pass && (
        <Card style={styles.qrCard}>
          <View style={styles.qrWrapper}>
            <QrCode value={`${pass.payload}|${pass.signature}`} size={250} />
          </View>

          <Typography variant="body" style={styles.payload}>
            {pass.payload}
          </Typography>

          <View style={styles.footerRow}>
            <Typography
              variant="caption"
              color={secondsLeft <= 3 ? kineticTokens.colors.error : kineticTokens.colors.primary}
            >
              {isOffline ? 'Mode hors ligne — ' : ''}Expire dans {secondsLeft}s
            </Typography>
            <Button title="Rafraîchir" onPress={fetchPass} disabled={isOffline} variant="ghost" />
          </View>

          {isOffline && (
            <Typography variant="caption" color={kineticTokens.colors.error}>
              Connexion indisponible. Présente ce pass rapidement s'il est encore valide.
            </Typography>
          )}
        </Card>
      )}

      <Typography variant="caption" color={kineticTokens.colors['on-surface-variant']}>
        Le partenaire scanne le QR ou saisit le code suivi de la signature :{' '}
        {pass?.signature.slice(0, 16)}…
      </Typography>

      {/* NFC section — only rendered when hardware supports it */}
      {nfcSupported && pass && (
        <Card style={styles.nfcCard}>
          {nfcState === 'writing' ? (
            <>
              <Animated.View style={[styles.nfcIcon, { transform: [{ scale: nfcPulse }] }]}>
                <Typography variant="display" style={styles.nfcEmoji}>
                  📶
                </Typography>
              </Animated.View>
              <Typography variant="title" style={styles.nfcTitle}>
                Approchez le tag NFC…
              </Typography>
              <Typography variant="caption" color={kineticTokens.colors['on-surface-variant']}>
                Posez l'arrière de votre téléphone sur le lecteur NFC du partenaire.
              </Typography>
              <Button title="Annuler" onPress={cancelNfcWrite} variant="ghost" />
            </>
          ) : nfcState === 'success' ? (
            <>
              <Typography variant="title" color={kineticTokens.colors.success}>
                Tag NFC écrit ✓
              </Typography>
              <Typography variant="caption" color={kineticTokens.colors['on-surface-variant']}>
                Présentez le tag au lecteur du partenaire.
              </Typography>
            </>
          ) : nfcState === 'error' ? (
            <>
              <Typography variant="caption" color={kineticTokens.colors.error}>
                Écriture NFC échouée. Réessayez ou utilisez le QR.
              </Typography>
              <Button title="Réessayer NFC" onPress={handleNfcWrite} variant="secondary" />
            </>
          ) : (
            <>
              <Typography variant="caption" color={kineticTokens.colors['on-surface-variant']}>
                Ou présentez via NFC si votre partenaire dispose d'un lecteur.
              </Typography>
              <Button title="Écrire sur tag NFC" onPress={handleNfcWrite} variant="secondary" />
            </>
          )}
        </Card>
      )}

      <Button title="Fermer" onPress={() => router.back()} variant="ghost" />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: kineticTokens.colors.background,
  },
  content: {
    padding: kineticTokens.spacing.lg,
    gap: kineticTokens.spacing.md,
    paddingBottom: kineticTokens.spacing.xl * 2,
    alignItems: 'stretch',
  },
  title: {
    color: kineticTokens.colors.primary,
  },
  summaryCard: {
    gap: kineticTokens.spacing.sm,
  },
  qrCard: {
    gap: kineticTokens.spacing.md,
    alignItems: 'center',
    padding: kineticTokens.spacing.xl,
  },
  qrWrapper: {
    backgroundColor: kineticTokens.colors['on-primary'],
    padding: kineticTokens.spacing.md,
    borderRadius: kineticTokens.spacing.md,
  },
  payload: {
    fontFamily: kineticTokens.typography.label.fontFamily,
    textAlign: 'center',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
  },
  nfcCard: {
    gap: kineticTokens.spacing.md,
    alignItems: 'center',
    padding: kineticTokens.spacing.lg,
  },
  nfcIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: kineticTokens.colors['surface-container-high'],
    alignItems: 'center',
    justifyContent: 'center',
  },
  nfcEmoji: {
    fontSize: 36,
    lineHeight: 44,
  },
  nfcTitle: {
    textAlign: 'center',
  },
});
