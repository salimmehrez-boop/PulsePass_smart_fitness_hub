import { useState, useEffect, useRef } from 'react';
import { StyleSheet, ScrollView, TextInput, View, Animated } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Typography, Button, Card, kineticTokens } from '@pulsepass/ui';
import { api } from '../../lib/api';
import { isNfcSupported, readPassFromNfcTag, cancelNfc } from '../../lib/nfc';

interface NewBadge {
  name: string;
  creditReward: number;
}

interface CheckInResponse {
  id: string;
  status: string;
  checkedInAt: string;
  newBadges: NewBadge[];
}

export default function PartnerCheckInScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [mode, setMode] = useState<'camera' | 'nfc' | 'manual'>('camera');
  const [payload, setPayload] = useState('');
  const [signature, setSignature] = useState('');
  const [result, setResult] = useState<CheckInResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [scanned, setScanned] = useState(false);
  const [nfcSupported, setNfcSupported] = useState(false);
  const [nfcReading, setNfcReading] = useState(false);
  const nfcPulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    isNfcSupported().then(setNfcSupported);
  }, []);

  useEffect(() => {
    if (!nfcReading) {
      nfcPulse.setValue(1);
      return;
    }
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(nfcPulse, { toValue: 1.2, duration: 800, useNativeDriver: true }),
        Animated.timing(nfcPulse, { toValue: 1, duration: 800, useNativeDriver: true }),
      ])
    );
    anim.start();
    return () => anim.stop();
  }, [nfcReading, nfcPulse]);

  function parseScan(data: string): { payload: string; signature: string } | null {
    const trimmed = data.trim();
    const separatorIndex = trimmed.lastIndexOf('|');
    if (separatorIndex > 0) {
      return {
        payload: trimmed.slice(0, separatorIndex),
        signature: trimmed.slice(separatorIndex + 1),
      };
    }
    return null;
  }

  async function handleCheckIn(input: { payload: string; signature: string }) {
    if (!input.payload.trim() || !input.signature.trim()) return;

    setIsSubmitting(true);
    setError(null);
    setResult(null);

    try {
      const data = (await api.post('/bookings/check-in', input)) as CheckInResponse;
      setResult(data);
      setPayload('');
      setSignature('');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Le check-in a échoué.';
      setError(message);
    } finally {
      setIsSubmitting(false);
      setScanned(false);
    }
  }

  function handleBarcodeScan(scanningResult: { data: string }) {
    if (scanned || isSubmitting) return;
    const parsed = parseScan(scanningResult.data);
    if (!parsed) {
      setError('QR code invalide. Veuillez réessayer ou saisir manuellement.');
      return;
    }
    setScanned(true);
    setPayload(parsed.payload);
    setSignature(parsed.signature);
    handleCheckIn(parsed);
  }

  function handleManualSubmit() {
    handleCheckIn({ payload, signature });
  }

  async function handleNfcScan() {
    setNfcReading(true);
    setError(null);
    const passString = await readPassFromNfcTag();
    setNfcReading(false);
    if (!passString) {
      setError('Lecture NFC annulée ou tag invalide.');
      return;
    }
    const parsed = parseScan(passString);
    if (!parsed) {
      setError('Tag NFC invalide. Demandez au membre de recharger son pass.');
      return;
    }
    setPayload(parsed.payload);
    setSignature(parsed.signature);
    handleCheckIn(parsed);
  }

  function cancelNfcScan() {
    cancelNfc();
    setNfcReading(false);
  }

  function resetScan() {
    setScanned(false);
    setResult(null);
    setError(null);
  }

  const showManual = mode === 'manual' || !permission?.granted;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Typography variant="headline" style={styles.title}>
        Check-in partenaire
      </Typography>

      {!permission?.granted && (
        <Typography variant="body">
          La caméra est nécessaire pour scanner le QR code du client.
        </Typography>
      )}

      {!permission?.granted && <Button title="Autoriser la caméra" onPress={requestPermission} />}

      {/* Mode tabs */}
      <View style={styles.modeTabs}>
        <Button
          title="QR"
          onPress={() => {
            setMode('camera');
            resetScan();
          }}
          variant={mode === 'camera' ? 'primary' : 'ghost'}
          style={styles.modeTab}
        />
        {nfcSupported && (
          <Button
            title="NFC"
            onPress={() => {
              setMode('nfc');
              resetScan();
            }}
            variant={mode === 'nfc' ? 'primary' : 'ghost'}
            style={styles.modeTab}
          />
        )}
        <Button
          title="Manuel"
          onPress={() => {
            setMode('manual');
            resetScan();
          }}
          variant={mode === 'manual' ? 'primary' : 'ghost'}
          style={styles.modeTab}
        />
      </View>

      {permission?.granted && mode === 'camera' && (
        <View style={styles.cameraContainer}>
          <CameraView
            style={styles.camera}
            facing="back"
            barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
            onBarcodeScanned={handleBarcodeScan}
          />
          <Typography variant="caption" color={kineticTokens.colors['on-surface-variant']}>
            Placez le QR code dans le cadre
          </Typography>
        </View>
      )}

      {mode === 'nfc' && nfcSupported && (
        <Card style={styles.nfcCard}>
          {nfcReading ? (
            <>
              <Animated.View style={[styles.nfcIcon, { transform: [{ scale: nfcPulse }] }]}>
                <Typography variant="display" style={styles.nfcEmoji}>
                  📶
                </Typography>
              </Animated.View>
              <Typography variant="title" style={styles.nfcHint}>
                Approchez le tag NFC du membre…
              </Typography>
              <Typography variant="caption" color={kineticTokens.colors['on-surface-variant']}>
                Posez votre téléphone sur le tag NFC que le membre vous présente.
              </Typography>
              <Button title="Annuler" onPress={cancelNfcScan} variant="ghost" />
            </>
          ) : (
            <>
              <Typography variant="caption" color={kineticTokens.colors['on-surface-variant']}>
                Le membre doit d'abord écrire son pass sur un tag NFC depuis son écran d'accès.
              </Typography>
              <Button
                title={isSubmitting ? 'Validation...' : 'Scanner un tag NFC'}
                onPress={handleNfcScan}
                disabled={isSubmitting}
              />
            </>
          )}
        </Card>
      )}

      {(showManual || (mode === 'camera' && !permission?.granted)) && (
        <>
          <Typography variant="body">Ou saisissez le pass manuellement :</Typography>
          <TextInput
            style={styles.input}
            value={payload}
            onChangeText={setPayload}
            placeholder="Payload"
            placeholderTextColor={kineticTokens.colors['on-surface-variant']}
            autoCapitalize="none"
            autoCorrect={false}
          />
          <TextInput
            style={styles.input}
            value={signature}
            onChangeText={setSignature}
            placeholder="Signature"
            placeholderTextColor={kineticTokens.colors['on-surface-variant']}
            autoCapitalize="none"
            autoCorrect={false}
          />
          <Button
            title={isSubmitting ? 'Validation...' : 'Valider le check-in'}
            onPress={handleManualSubmit}
            disabled={!payload.trim() || !signature.trim() || isSubmitting}
          />
        </>
      )}

      {error && (
        <Typography variant="caption" color={kineticTokens.colors.error}>
          {error}
        </Typography>
      )}

      {result && (
        <Card style={styles.resultCard}>
          <Typography variant="title" color={kineticTokens.colors.success}>
            Check-in validé ✓
          </Typography>
          <Typography variant="caption">
            Validé le {new Date(result.checkedInAt).toLocaleString('fr-FR')}
          </Typography>
          {result.newBadges.length > 0 && (
            <View style={styles.badgesBlock}>
              <Typography variant="label" color={kineticTokens.colors.primary}>
                🏅 {result.newBadges.length} badge
                {result.newBadges.length > 1 ? 's' : ''} débloqué
                {result.newBadges.length > 1 ? 's' : ''} pour ce client
              </Typography>
              {result.newBadges.map(badge => (
                <Typography
                  key={badge.name}
                  variant="caption"
                  color={kineticTokens.colors['on-surface-variant']}
                >
                  • {badge.name}
                  {badge.creditReward > 0 ? ` (+${badge.creditReward} crédits)` : ''}
                </Typography>
              ))}
            </View>
          )}
          <Button title="Scanner le suivant" onPress={resetScan} variant="secondary" />
        </Card>
      )}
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
  },
  title: {
    color: kineticTokens.colors.primary,
  },
  cameraContainer: {
    aspectRatio: 1,
    borderRadius: kineticTokens.radius.lg,
    overflow: 'hidden',
    gap: kineticTokens.spacing.sm,
  },
  camera: {
    flex: 1,
  },
  modeTabs: {
    flexDirection: 'row',
    gap: kineticTokens.spacing.sm,
  },
  modeTab: {
    flex: 1,
  },
  nfcCard: {
    gap: kineticTokens.spacing.md,
    alignItems: 'center',
    padding: kineticTokens.spacing.xl,
  },
  nfcIcon: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: kineticTokens.colors['surface-container-high'],
    alignItems: 'center',
    justifyContent: 'center',
  },
  nfcEmoji: {
    fontSize: 40,
    lineHeight: 48,
  },
  nfcHint: {
    textAlign: 'center',
  },
  input: {
    backgroundColor: kineticTokens.colors['surface-container-high'],
    color: kineticTokens.colors['on-surface'],
    borderRadius: kineticTokens.radius.lg,
    padding: kineticTokens.spacing.md,
    fontFamily: kineticTokens.typography.body.fontFamily,
    fontSize: kineticTokens.typography.body.fontSize,
  },
  resultCard: {
    gap: kineticTokens.spacing.sm,
  },
  badgesBlock: {
    gap: kineticTokens.spacing.xs,
    paddingTop: kineticTokens.spacing.xs,
    borderTopWidth: 1,
    borderTopColor: kineticTokens.colors['surface-container-high'],
  },
});
