import { useState } from 'react';
import { StyleSheet, ScrollView, TextInput, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Typography, Button, Card, kineticTokens } from '@pulsepass/ui';
import { api } from '../../lib/api';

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
  const [mode, setMode] = useState<'camera' | 'manual'>('camera');
  const [qrToken, setQrToken] = useState('');
  const [result, setResult] = useState<CheckInResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [scanned, setScanned] = useState(false);

  async function handleCheckIn(token: string) {
    const trimmed = token.trim();
    if (!trimmed) return;

    setIsSubmitting(true);
    setError(null);
    setResult(null);

    try {
      const data = (await api.post('/bookings/check-in', {
        qrToken: trimmed,
      })) as CheckInResponse;
      setResult(data);
      setQrToken('');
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
    setScanned(true);
    handleCheckIn(scanningResult.data);
  }

  function handleManualSubmit() {
    handleCheckIn(qrToken);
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

      {showManual && (
        <>
          <Typography variant="body">Ou saisissez le QR token manuellement :</Typography>
          <TextInput
            style={styles.input}
            value={qrToken}
            onChangeText={setQrToken}
            placeholder="QR token"
            placeholderTextColor={kineticTokens.colors['on-surface-variant']}
            autoCapitalize="none"
            autoCorrect={false}
          />
          <Button
            title={isSubmitting ? 'Validation...' : 'Valider le check-in'}
            onPress={handleManualSubmit}
            disabled={!qrToken.trim() || isSubmitting}
          />
        </>
      )}

      {permission?.granted && (
        <Button
          title={mode === 'camera' ? 'Passer en saisie manuelle' : 'Passer au scan QR'}
          onPress={() => {
            setMode(mode === 'camera' ? 'manual' : 'camera');
            resetScan();
          }}
          variant="ghost"
        />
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
