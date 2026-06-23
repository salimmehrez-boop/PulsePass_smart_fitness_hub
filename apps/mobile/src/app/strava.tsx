import { useState, useCallback, useEffect } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Platform,
  ActivityIndicator,
  Linking,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Typography, kineticTokens } from '@pulsepass/ui';
import { MaterialCommunityIcons, MaterialIcons } from '@expo/vector-icons';
import { api } from '../lib/api';

interface StravaStatus {
  connected: boolean;
  lastSyncedAt: string | null;
}

interface SyncResult {
  synced: number;
  activitiesProcessed: number;
}

function formatSyncDate(iso: string | null) {
  if (!iso) return 'Jamais';
  return new Date(iso).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function StravaScreen() {
  const router = useRouter();
  const [status, setStatus] = useState<StravaStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  const [syncResult, setSyncResult] = useState<SyncResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchStatus = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = (await api.get('/strava/status')) as StravaStatus;
      setStatus(data);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Erreur de chargement.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStatus();
  }, [fetchStatus]);

  // Listen for deep link after Strava OAuth callback
  useEffect(() => {
    const sub = Linking.addEventListener('url', event => {
      if (event.url.includes('strava-connected')) {
        fetchStatus();
      }
    });
    return () => sub.remove();
  }, [fetchStatus]);

  const handleConnect = useCallback(async () => {
    // The backend at /strava/connect redirects to Strava OAuth — open in browser
    // We need the auth token in the URL; for mobile, we include it as a query param
    // via the deep link. For simplicity we use the API base URL.
    const apiBase = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000';
    await Linking.openURL(`${apiBase}/strava/connect`);
  }, []);

  const handleSync = useCallback(async () => {
    setSyncing(true);
    setSyncResult(null);
    setError(null);
    try {
      const result = (await api.post('/strava/sync', {})) as SyncResult;
      setSyncResult(result);
      await fetchStatus();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Erreur de synchronisation.');
    } finally {
      setSyncing(false);
    }
  }, [fetchStatus]);

  const handleDisconnect = useCallback(async () => {
    setDisconnecting(true);
    setError(null);
    try {
      await (api as unknown as { delete: (url: string) => Promise<unknown> }).delete(
        '/strava/disconnect'
      );
      setStatus({ connected: false, lastSyncedAt: null });
      setSyncResult(null);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Erreur lors de la déconnexion.');
    } finally {
      setDisconnecting(false);
    }
  }, []);

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.headerBack} onPress={() => router.back()}>
          <MaterialIcons name="arrow-back" size={22} color={kineticTokens.colors['on-surface']} />
        </TouchableOpacity>
        <Typography variant="label" style={styles.headerTitle}>
          CONNEXION STRAVA
        </Typography>
        <View style={{ width: 36 }} />
      </View>

      <View style={styles.content}>
        {/* Strava Logo Card */}
        <View style={styles.stravaCard}>
          <View style={styles.stravaLogo}>
            <MaterialCommunityIcons name="run-fast" size={40} color="#FC4C02" />
          </View>
          <Typography variant="headline" style={styles.stravaTitle}>
            Strava
          </Typography>
          <Typography variant="body" style={styles.stravaDesc}>
            Importez vos activités Strava automatiquement pour alimenter votre score de santé et vos
            badges PulsePass.
          </Typography>
        </View>

        {loading ? (
          <View style={styles.centered}>
            <ActivityIndicator size="large" color={kineticTokens.colors['primary-container']} />
          </View>
        ) : (
          <>
            {/* Status */}
            <View style={styles.statusCard}>
              <View style={styles.statusRow}>
                <View style={[styles.statusDot, status?.connected && styles.statusDotActive]} />
                <Typography variant="label" style={styles.statusText}>
                  {status?.connected ? 'Compte connecté' : 'Non connecté'}
                </Typography>
              </View>
              {status?.connected && (
                <Typography variant="label" style={styles.lastSync}>
                  Dernière sync : {formatSyncDate(status.lastSyncedAt)}
                </Typography>
              )}
            </View>

            {/* Error */}
            {error && (
              <View style={styles.errorBox}>
                <MaterialIcons name="error-outline" size={16} color={kineticTokens.colors.error} />
                <Typography variant="body" style={styles.errorText}>
                  {error}
                </Typography>
              </View>
            )}

            {/* Sync result */}
            {syncResult && (
              <View style={styles.successBox}>
                <MaterialIcons
                  name="check-circle-outline"
                  size={16}
                  color={kineticTokens.colors['primary-container']}
                />
                <Typography variant="body" style={styles.successText}>
                  {syncResult.activitiesProcessed} activité
                  {syncResult.activitiesProcessed > 1 ? 's' : ''} traitée
                  {syncResult.activitiesProcessed > 1 ? 's' : ''} — {syncResult.synced} points
                  synchronisés.
                </Typography>
              </View>
            )}

            {/* Actions */}
            {!status?.connected ? (
              <TouchableOpacity style={styles.connectBtn} onPress={handleConnect}>
                <MaterialCommunityIcons name="run-fast" size={18} color="#fff" />
                <Typography variant="label" style={styles.connectText}>
                  CONNECTER STRAVA
                </Typography>
              </TouchableOpacity>
            ) : (
              <View style={styles.actions}>
                <TouchableOpacity
                  style={[styles.syncBtn, syncing && { opacity: 0.5 }]}
                  onPress={handleSync}
                  disabled={syncing}
                >
                  {syncing ? (
                    <ActivityIndicator size="small" color="#000" />
                  ) : (
                    <>
                      <MaterialIcons name="sync" size={18} color="#000" />
                      <Typography variant="label" style={styles.syncText}>
                        SYNCHRONISER
                      </Typography>
                    </>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.disconnectBtn, disconnecting && { opacity: 0.5 }]}
                  onPress={handleDisconnect}
                  disabled={disconnecting}
                >
                  {disconnecting ? (
                    <ActivityIndicator size="small" color={kineticTokens.colors.error} />
                  ) : (
                    <Typography variant="label" style={styles.disconnectText}>
                      DÉCONNECTER
                    </Typography>
                  )}
                </TouchableOpacity>
              </View>
            )}

            {/* What's imported */}
            <View style={styles.section}>
              <Typography variant="label" style={styles.sectionTitle}>
                CE QUI EST IMPORTÉ
              </Typography>
              <View style={styles.metricsList}>
                {[
                  { icon: 'directions-run', label: 'Entraînements' },
                  { icon: 'straighten', label: 'Distance (m)' },
                  { icon: 'timer', label: 'Minutes actives' },
                  { icon: 'local-fire-department', label: 'Calories brûlées' },
                ].map(({ icon, label }) => (
                  <View key={label} style={styles.metricRow}>
                    <MaterialIcons
                      name={icon as never}
                      size={16}
                      color={kineticTokens.colors['primary-container']}
                    />
                    <Typography variant="body" style={styles.metricLabel}>
                      {label}
                    </Typography>
                  </View>
                ))}
              </View>
            </View>
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: kineticTokens.colors.background },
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
  headerTitle: {
    color: kineticTokens.colors['on-surface'],
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 1.5,
  },

  content: { flex: 1, padding: 20, gap: 16 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },

  stravaCard: {
    backgroundColor: kineticTokens.colors['surface-container'],
    borderRadius: 12,
    borderWidth: 1,
    borderColor: kineticTokens.colors['surface-container-high'],
    padding: 20,
    alignItems: 'center',
    gap: 8,
  },
  stravaLogo: {
    width: 72,
    height: 72,
    borderRadius: 20,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FC4C02',
  },
  stravaTitle: { color: kineticTokens.colors['on-surface'], fontSize: 22, fontWeight: '800' },
  stravaDesc: {
    color: kineticTokens.colors['on-surface-variant'],
    textAlign: 'center',
    fontSize: 13,
    lineHeight: 19,
  },

  statusCard: {
    backgroundColor: kineticTokens.colors['surface-container'],
    borderRadius: 8,
    borderWidth: 1,
    borderColor: kineticTokens.colors['surface-container-high'],
    padding: 14,
    gap: 4,
  },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: kineticTokens.colors['on-surface-variant'],
  },
  statusDotActive: { backgroundColor: '#4CAF50' },
  statusText: { color: kineticTokens.colors['on-surface'], fontSize: 13, fontWeight: '600' },
  lastSync: { color: kineticTokens.colors['on-surface-variant'], fontSize: 11, letterSpacing: 0.3 },

  errorBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: 'rgba(255,82,82,0.08)',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,82,82,0.2)',
  },
  errorText: { flex: 1, color: kineticTokens.colors.error, fontSize: 12 },
  successBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: 'rgba(195,244,0,0.06)',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(195,244,0,0.2)',
  },
  successText: { flex: 1, color: kineticTokens.colors['primary-container'], fontSize: 12 },

  connectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FC4C02',
    borderRadius: 10,
    paddingVertical: 16,
  },
  connectText: { color: '#fff', fontWeight: '800', fontSize: 13, letterSpacing: 0.8 },

  actions: { gap: 8 },
  syncBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: kineticTokens.colors['primary-container'],
    borderRadius: 10,
    paddingVertical: 16,
  },
  syncText: { color: '#000', fontWeight: '800', fontSize: 13, letterSpacing: 0.8 },
  disconnectBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: kineticTokens.colors.error,
  },
  disconnectText: {
    color: kineticTokens.colors.error,
    fontWeight: '700',
    fontSize: 12,
    letterSpacing: 0.5,
  },

  section: { gap: 10 },
  sectionTitle: {
    color: kineticTokens.colors['on-surface-variant'],
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  metricsList: {
    backgroundColor: kineticTokens.colors['surface-container'],
    borderRadius: 8,
    borderWidth: 1,
    borderColor: kineticTokens.colors['surface-container-high'],
    padding: 14,
    gap: 12,
  },
  metricRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  metricLabel: { color: kineticTokens.colors['on-surface'], fontSize: 14 },
});
