import { useState, useCallback, useEffect } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  Modal,
  Platform,
  ActivityIndicator,
  Switch,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Typography, kineticTokens } from '@pulsepass/ui';
import { MaterialIcons } from '@expo/vector-icons';
import { api } from '../../../lib/api';

// ─── Types ───────────────────────────────────────────────────────────────────

interface Driver {
  id: string;
  firstName: string | null;
  lastName: string | null;
  avatarUrl: string | null;
}

interface CarpoolOffer {
  id: string;
  departureCity: string;
  departureAt: string;
  seats: number;
  acceptsBike: boolean;
  departureLatitude: number | null;
  departureLongitude: number | null;
  distanceKm: number | null;
  driver: Driver;
  createdAt: string;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function driverName(d: Driver) {
  return [d.firstName, d.lastName].filter(Boolean).join(' ') || 'Conducteur';
}

function formatDepartureDate(iso: string) {
  return new Date(iso).toLocaleDateString('fr-FR', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

// ─── OfferCard ───────────────────────────────────────────────────────────────

function OfferCard({
  offer,
  myId,
  onDelete,
  onContact,
}: {
  offer: CarpoolOffer;
  myId: string;
  onDelete: (id: string) => void;
  onContact: (offer: CarpoolOffer) => void;
}) {
  const isDriver = offer.driver.id === myId;

  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={styles.driverInfo}>
          <View style={styles.avatar}>
            <Typography variant="label" style={styles.avatarText}>
              {(
                (offer.driver.firstName?.[0] ?? '') + (offer.driver.lastName?.[0] ?? '')
              ).toUpperCase() || '?'}
            </Typography>
          </View>
          <View style={{ gap: 1 }}>
            <Typography variant="label" style={styles.driverName}>
              {driverName(offer.driver)}
            </Typography>
            <Typography variant="label" style={styles.cardMeta}>
              Conducteur
            </Typography>
          </View>
        </View>
        {isDriver ? (
          <TouchableOpacity onPress={() => onDelete(offer.id)} style={styles.deleteBtn}>
            <MaterialIcons name="delete-outline" size={18} color={kineticTokens.colors.error} />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity onPress={() => onContact(offer)} style={styles.contactBtn}>
            <MaterialIcons name="chat" size={18} color="#000" />
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.cardRow}>
        <MaterialIcons name="place" size={16} color={kineticTokens.colors['primary-container']} />
        <Typography variant="body" style={styles.cardValue}>
          {offer.departureCity}
        </Typography>
      </View>

      {offer.distanceKm !== null && (
        <View style={styles.cardRow}>
          <MaterialIcons
            name="straighten"
            size={16}
            color={kineticTokens.colors['primary-container']}
          />
          <Typography variant="body" style={styles.cardValue}>
            {offer.distanceKm} km de vous
          </Typography>
        </View>
      )}

      <View style={styles.cardRow}>
        <MaterialIcons
          name="access-time"
          size={16}
          color={kineticTokens.colors['primary-container']}
        />
        <Typography variant="body" style={styles.cardValue}>
          {formatDepartureDate(offer.departureAt)}
        </Typography>
      </View>

      <View style={styles.cardFooter}>
        <View style={styles.seatBadge}>
          <MaterialIcons
            name="airline-seat-recline-normal"
            size={13}
            color={kineticTokens.colors['on-surface']}
          />
          <Typography variant="label" style={styles.seatText}>
            {offer.seats} place{offer.seats > 1 ? 's' : ''}
          </Typography>
        </View>
        {offer.acceptsBike && (
          <View style={styles.bikeBadge}>
            <MaterialIcons
              name="directions-bike"
              size={13}
              color={kineticTokens.colors['primary-container']}
            />
            <Typography variant="label" style={styles.bikeText}>
              Vélo OK
            </Typography>
          </View>
        )}
      </View>
    </View>
  );
}

// ─── Create Offer Modal ───────────────────────────────────────────────────────

function CreateOfferModal({
  visible,
  onClose,
  onSubmit,
  submitting,
}: {
  visible: boolean;
  onClose: () => void;
  onSubmit: (data: {
    departureCity: string;
    departureAt: string;
    seats: number;
    acceptsBike: boolean;
    departureLatitude?: number;
    departureLongitude?: number;
  }) => void;
  submitting: boolean;
}) {
  const [city, setCity] = useState('');
  const [dateStr, setDateStr] = useState('');
  const [seats, setSeats] = useState('3');
  const [bike, setBike] = useState(false);
  const [latStr, setLatStr] = useState('');
  const [lngStr, setLngStr] = useState('');

  function handleSubmit() {
    if (!city.trim() || !dateStr.trim()) return;
    const seatsNum = parseInt(seats, 10);
    if (isNaN(seatsNum) || seatsNum < 1 || seatsNum > 8) return;
    const payload: Parameters<typeof onSubmit>[0] = {
      departureCity: city.trim(),
      departureAt: new Date(dateStr).toISOString(),
      seats: seatsNum,
      acceptsBike: bike,
    };
    const lat = parseFloat(latStr);
    const lng = parseFloat(lngStr);
    if (!isNaN(lat) && !isNaN(lng)) {
      payload.departureLatitude = lat;
      payload.departureLongitude = lng;
    }
    onSubmit(payload);
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={modalStyles.container}>
        <View style={modalStyles.header}>
          <TouchableOpacity onPress={onClose}>
            <MaterialIcons name="close" size={22} color={kineticTokens.colors['on-surface']} />
          </TouchableOpacity>
          <Typography variant="label" style={modalStyles.title}>
            PROPOSER UN TRAJET
          </Typography>
          <View style={{ width: 22 }} />
        </View>

        <View style={modalStyles.form}>
          <View style={modalStyles.field}>
            <Typography variant="label" style={modalStyles.label}>
              VILLE DE DÉPART
            </Typography>
            <TextInput
              style={modalStyles.input}
              value={city}
              onChangeText={setCity}
              placeholder="ex: Paris, Bordeaux…"
              placeholderTextColor={kineticTokens.colors['on-surface-variant']}
              maxLength={100}
            />
          </View>

          <View style={modalStyles.field}>
            <Typography variant="label" style={modalStyles.label}>
              DATE ET HEURE DE DÉPART
            </Typography>
            <TextInput
              style={modalStyles.input}
              value={dateStr}
              onChangeText={setDateStr}
              placeholder="ex: 2026-07-15T08:00"
              placeholderTextColor={kineticTokens.colors['on-surface-variant']}
            />
            <Typography variant="label" style={modalStyles.hint}>
              Format: AAAA-MM-JJTHH:MM
            </Typography>
          </View>

          <View style={modalStyles.field}>
            <Typography variant="label" style={modalStyles.label}>
              PLACES DISPONIBLES (1-8)
            </Typography>
            <TextInput
              style={modalStyles.input}
              value={seats}
              onChangeText={setSeats}
              keyboardType="number-pad"
              maxLength={1}
            />
          </View>

          <View style={modalStyles.field}>
            <Typography variant="label" style={modalStyles.label}>
              LATITUDE / LONGITUDE (optionnel)
            </Typography>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TextInput
                style={[modalStyles.input, { flex: 1 }]}
                value={latStr}
                onChangeText={setLatStr}
                placeholder="Lat"
                keyboardType="numbers-and-punctuation"
                placeholderTextColor={kineticTokens.colors['on-surface-variant']}
              />
              <TextInput
                style={[modalStyles.input, { flex: 1 }]}
                value={lngStr}
                onChangeText={setLngStr}
                placeholder="Lng"
                keyboardType="numbers-and-punctuation"
                placeholderTextColor={kineticTokens.colors['on-surface-variant']}
              />
            </View>
            <Typography variant="label" style={modalStyles.hint}>
              Pour le matching géographique
            </Typography>
          </View>

          <View style={modalStyles.switchRow}>
            <View style={{ flex: 1 }}>
              <Typography variant="label" style={modalStyles.label}>
                ACCEPTE LES VÉLOS
              </Typography>
              <Typography variant="body" style={modalStyles.hint}>
                Le vélo peut être transporté dans le coffre
              </Typography>
            </View>
            <Switch
              value={bike}
              onValueChange={setBike}
              trackColor={{
                false: kineticTokens.colors['surface-container-high'],
                true: kineticTokens.colors['primary-container'],
              }}
              thumbColor={bike ? '#000' : kineticTokens.colors['on-surface-variant']}
            />
          </View>
        </View>

        <TouchableOpacity
          style={[modalStyles.submitBtn, submitting && { opacity: 0.5 }]}
          onPress={handleSubmit}
          disabled={submitting}
        >
          {submitting ? (
            <ActivityIndicator size="small" color="#000" />
          ) : (
            <Typography variant="label" style={modalStyles.submitText}>
              PUBLIER L'OFFRE
            </Typography>
          )}
        </TouchableOpacity>
      </View>
    </Modal>
  );
}

// ─── Main Screen ─────────────────────────────────────────────────────────────

export default function CarpoolScreen() {
  const { id: eventId } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [offers, setOffers] = useState<CarpoolOffer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [myId, setMyId] = useState('');
  const [passengerLat, setPassengerLat] = useState('');
  const [passengerLng, setPassengerLng] = useState('');
  const [maxDistance, setMaxDistance] = useState('50');

  useEffect(() => {
    api
      .get('/users/me')
      .then((u: unknown) => {
        if (u && typeof u === 'object' && 'id' in u) setMyId((u as { id: string }).id);
      })
      .catch(() => {});
  }, []);

  const fetchOffers = useCallback(async () => {
    if (!eventId) return;
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      const lat = parseFloat(passengerLat);
      const lng = parseFloat(passengerLng);
      const maxDist = parseFloat(maxDistance);
      if (!isNaN(lat)) params.set('lat', String(lat));
      if (!isNaN(lng)) params.set('lng', String(lng));
      if (!isNaN(maxDist)) params.set('maxDistanceKm', String(maxDist));

      const url = `/events/${eventId}/carpool${params.toString() ? `?${params.toString()}` : ''}`;
      const data = (await api.get(url)) as CarpoolOffer[];
      setOffers(data);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Erreur de chargement.');
    } finally {
      setLoading(false);
    }
  }, [eventId, passengerLat, passengerLng, maxDistance]);

  useEffect(() => {
    fetchOffers();
  }, [fetchOffers]);

  const handleCreate = useCallback(
    async (data: {
      departureCity: string;
      departureAt: string;
      seats: number;
      acceptsBike: boolean;
      departureLatitude?: number;
      departureLongitude?: number;
    }) => {
      if (!eventId) return;
      setSubmitting(true);
      try {
        const offer = (await api.post(`/events/${eventId}/carpool`, data)) as CarpoolOffer;
        setOffers(prev =>
          [offer, ...prev].sort(
            (a, b) => new Date(a.departureAt).getTime() - new Date(b.departureAt).getTime()
          )
        );
        setShowModal(false);
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : 'Erreur lors de la création.');
      } finally {
        setSubmitting(false);
      }
    },
    [eventId]
  );

  const handleDelete = useCallback(
    async (offerId: string) => {
      if (!eventId) return;
      try {
        await (api as unknown as { delete: (url: string) => Promise<unknown> }).delete(
          `/events/${eventId}/carpool/${offerId}`
        );
        setOffers(prev => prev.filter(o => o.id !== offerId));
      } catch (_e: unknown) {
        /* silent */
      }
    },
    [eventId]
  );

  const handleContact = useCallback(
    async (offer: CarpoolOffer) => {
      if (!eventId) return;
      try {
        await api.post(`/events/${eventId}/carpool/${offer.id}/contact`, {
          message: 'Bonjour, je suis intéressé par votre offre de covoiturage.',
        });
        router.push(`/messages/${offer.driver.id}` as never);
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : 'Erreur lors du contact.');
      }
    },
    [eventId, router]
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.headerBack} onPress={() => router.back()}>
          <MaterialIcons name="arrow-back" size={22} color={kineticTokens.colors['on-surface']} />
        </TouchableOpacity>
        <Typography variant="label" style={styles.headerTitle}>
          COVOITURAGE
        </Typography>
        <TouchableOpacity style={styles.headerBack} onPress={fetchOffers}>
          <MaterialIcons name="refresh" size={20} color={kineticTokens.colors['on-surface']} />
        </TouchableOpacity>
      </View>

      {/* Geo filter */}
      <View style={styles.filterBox}>
        <Typography variant="label" style={styles.filterTitle}>
          MATCHING GÉO
        </Typography>
        <View style={styles.filterRow}>
          <TextInput
            style={styles.filterInput}
            value={passengerLat}
            onChangeText={setPassengerLat}
            placeholder="Lat"
            keyboardType="numbers-and-punctuation"
            placeholderTextColor={kineticTokens.colors['on-surface-variant']}
          />
          <TextInput
            style={styles.filterInput}
            value={passengerLng}
            onChangeText={setPassengerLng}
            placeholder="Lng"
            keyboardType="numbers-and-punctuation"
            placeholderTextColor={kineticTokens.colors['on-surface-variant']}
          />
          <TextInput
            style={styles.filterInput}
            value={maxDistance}
            onChangeText={setMaxDistance}
            placeholder="km"
            keyboardType="number-pad"
            placeholderTextColor={kineticTokens.colors['on-surface-variant']}
          />
        </View>
      </View>

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={kineticTokens.colors['primary-container']} />
        </View>
      ) : error ? (
        <View style={styles.centered}>
          <MaterialIcons name="error-outline" size={40} color={kineticTokens.colors.error} />
          <Typography variant="body" style={styles.errorText}>
            {error}
          </Typography>
          <TouchableOpacity onPress={fetchOffers} style={styles.retryBtn}>
            <Typography variant="label" style={styles.retryText}>
              RÉESSAYER
            </Typography>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={offers}
          keyExtractor={o => o.id}
          renderItem={({ item }) => (
            <OfferCard offer={item} myId={myId} onDelete={handleDelete} onContact={handleContact} />
          )}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <View style={styles.infoBox}>
              <MaterialIcons
                name="info-outline"
                size={14}
                color={kineticTokens.colors['primary-container']}
              />
              <Typography variant="body" style={styles.infoText}>
                Organisez votre venue avec d'autres participants. Inscrivez-vous et proposez un
                trajet !
              </Typography>
            </View>
          }
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <MaterialIcons
                name="directions-car"
                size={48}
                color={kineticTokens.colors['on-surface-variant']}
              />
              <Typography variant="body" style={styles.emptyText}>
                Aucune offre de covoiturage.
              </Typography>
              <Typography variant="label" style={styles.emptySubText}>
                Proposez un trajet pour les autres participants !
              </Typography>
            </View>
          }
        />
      )}

      {/* FAB */}
      <TouchableOpacity style={styles.fab} onPress={() => setShowModal(true)}>
        <MaterialIcons name="add" size={24} color="#000" />
      </TouchableOpacity>

      <CreateOfferModal
        visible={showModal}
        onClose={() => setShowModal(false)}
        onSubmit={handleCreate}
        submitting={submitting}
      />
    </View>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: kineticTokens.colors.background },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 32 },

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

  filterBox: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: kineticTokens.colors['surface-container-high'],
  },
  filterTitle: {
    color: kineticTokens.colors['on-surface-variant'],
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 8,
  },
  filterRow: { flexDirection: 'row', gap: 8 },
  filterInput: {
    flex: 1,
    height: 40,
    backgroundColor: kineticTokens.colors['surface-container'],
    borderRadius: 8,
    borderWidth: 1,
    borderColor: kineticTokens.colors['surface-container-high'],
    paddingHorizontal: 10,
    color: kineticTokens.colors['on-surface'],
    fontSize: 13,
  },

  list: { padding: 16, gap: 12 },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: 'rgba(195,244,0,0.06)',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(195,244,0,0.15)',
    marginBottom: 4,
  },
  infoText: {
    flex: 1,
    color: kineticTokens.colors['on-surface-variant'],
    fontSize: 12,
    lineHeight: 18,
  },

  card: {
    backgroundColor: kineticTokens.colors['surface-container'],
    borderRadius: 12,
    borderWidth: 1,
    borderColor: kineticTokens.colors['surface-container-high'],
    padding: 14,
    gap: 10,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  driverInfo: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: kineticTokens.colors['primary-container'],
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: '#000', fontSize: 13, fontWeight: '800' },
  driverName: { color: kineticTokens.colors['on-surface'], fontSize: 14, fontWeight: '700' },
  cardMeta: { color: kineticTokens.colors['on-surface-variant'], fontSize: 10, letterSpacing: 0.3 },
  deleteBtn: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  contactBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: kineticTokens.colors['primary-container'],
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cardValue: { color: kineticTokens.colors['on-surface'], fontSize: 14 },
  cardFooter: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  seatBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 9999,
    backgroundColor: kineticTokens.colors['surface-container-high'],
  },
  seatText: { color: kineticTokens.colors['on-surface'], fontSize: 11 },
  bikeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 9999,
    backgroundColor: 'rgba(195,244,0,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(195,244,0,0.3)',
  },
  bikeText: { color: kineticTokens.colors['primary-container'], fontSize: 11 },

  emptyState: { alignItems: 'center', gap: 8, paddingTop: 60 },
  emptyText: { color: kineticTokens.colors['on-surface-variant'], textAlign: 'center' },
  emptySubText: {
    color: kineticTokens.colors['on-surface-variant'],
    fontSize: 10,
    letterSpacing: 0.5,
  },
  errorText: { color: kineticTokens.colors['on-surface-variant'], textAlign: 'center' },
  retryBtn: {
    backgroundColor: kineticTokens.colors['primary-container'],
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  retryText: { color: '#000', fontWeight: '800', fontSize: 11, letterSpacing: 0.8 },

  fab: {
    position: 'absolute',
    bottom: 28,
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: kineticTokens.colors['primary-container'],
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
});

const modalStyles = StyleSheet.create({
  container: { flex: 1, backgroundColor: kineticTokens.colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'ios' ? 56 : 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: kineticTokens.colors['surface-container-high'],
  },
  title: {
    color: kineticTokens.colors['on-surface'],
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  form: { padding: 20, gap: 20 },
  field: { gap: 6 },
  label: {
    color: kineticTokens.colors['on-surface-variant'],
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1,
  },
  hint: { color: kineticTokens.colors['on-surface-variant'], fontSize: 10, marginTop: 2 },
  input: {
    backgroundColor: kineticTokens.colors['surface-container'],
    borderRadius: 8,
    borderWidth: 1,
    borderColor: kineticTokens.colors['surface-container-high'],
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: kineticTokens.colors['on-surface'],
    fontSize: 14,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    backgroundColor: kineticTokens.colors['surface-container'],
    borderRadius: 8,
    borderWidth: 1,
    borderColor: kineticTokens.colors['surface-container-high'],
    padding: 14,
  },
  submitBtn: {
    margin: 20,
    backgroundColor: kineticTokens.colors['primary-container'],
    paddingVertical: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  submitText: { color: '#000', fontWeight: '800', fontSize: 13, letterSpacing: 0.8 },
});
