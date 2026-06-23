import { useEffect, useState, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Share,
  Platform,
  Linking,
  Text,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import { MapView, Marker, Polyline, type LatLng } from '../../../components/MapView';
import { CATEGORY_LABELS, LEVEL_LABELS, ACTIVITY_LABELS } from '../../../types/events';
import { api } from '../../../lib/api';
import type { EventDetail } from '../../../types/eventDetail';

const LIME = '#ccff00';
const BG = '#131313';
const SURFACE = '#201f1f';
const SURFACE_LOW = '#1c1b1b';
const STROKE = '#333333';
const ON_SURFACE = '#e5e2e1';
const ON_SURFACE_VARIANT = '#c4c9ac';
const PRIMARY_CONTAINER = '#c3f400';

interface GeoJsonLineString {
  type: 'LineString';
  coordinates: [number, number][];
}

function formatDateRange(startAt: string, endAt: string) {
  const start = new Date(startAt);
  const end = new Date(endAt);
  const sameDay = start.toDateString() === end.toDateString();
  if (sameDay) {
    return `${start.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} · ${start.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })} – ${end.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`;
  }
  return `${start.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })} – ${end.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}`;
}

function formatPrice(price: number) {
  if (price === 0) return 'Gratuit – Membres';
  return `${(price / 100).toFixed(0)} MAD / pers.`;
}

function openMaps(lat: number, lng: number, label: string) {
  const url = Platform.select({
    ios: `maps://app?daddr=${lat},${lng}&q=${encodeURIComponent(label)}`,
    android: `geo:${lat},${lng}?q=${encodeURIComponent(label)}`,
    default: `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`,
  });
  if (url) Linking.openURL(url).catch(() => null);
}

function geoJsonToLatLng(g: GeoJsonLineString): LatLng[] {
  return g.coordinates.map(([lng, lat]) => ({ latitude: lat, longitude: lng }));
}

function categoryLabel(category: string) {
  if (category === 'OFFICIAL_COMPETITION') return 'Compétition Officielle';
  return CATEGORY_LABELS[category as keyof typeof CATEGORY_LABELS] ?? category;
}

export default function EventDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [event, setEvent] = useState<EventDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    (api.get(`/events/${id}`) as Promise<EventDetail>)
      .then(data => setEvent(data))
      .catch(() => setError('Événement introuvable.'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleShare = useCallback(async () => {
    if (!event) return;
    await Share.share({ title: event.title, message: `${event.title}\n${event.address}` });
  }, [event]);

  if (loading) {
    return (
      <View style={s.centered}>
        <ActivityIndicator color={LIME} size="large" />
      </View>
    );
  }

  if (error || !event) {
    return (
      <View style={s.centered}>
        <MaterialIcons name="error-outline" size={48} color="#cf6679" />
        <Text style={s.errorText}>{error ?? 'Événement introuvable.'}</Text>
        <TouchableOpacity onPress={() => router.back()} style={s.backBtn}>
          <Text style={s.backBtnText}>Retour</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const isFull = event.placesLeft === 0 || event.status === 'FULL';
  const fillPct = event.capacity > 0 ? Math.round(((event.capacity - event.placesLeft) / event.capacity) * 100) : 0;
  const orgName = event.organizer
    ? [event.organizer.firstName, event.organizer.lastName].filter(Boolean).join(' ') || 'Organisateur'
    : null;

  return (
    <View style={s.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.scroll}>

        {/* ── HERO ── */}
        <View style={s.hero}>
          <View style={s.heroGradient} />

          {/* Header controls */}
          <View style={s.headerRow}>
            <TouchableOpacity style={s.iconBtn} onPress={() => router.back()}>
              <MaterialIcons name="arrow-back" size={22} color={ON_SURFACE} />
            </TouchableOpacity>
            <TouchableOpacity style={s.iconBtn} onPress={handleShare}>
              <MaterialIcons name="share" size={22} color={ON_SURFACE} />
            </TouchableOpacity>
          </View>

          {/* Hero content */}
          <View style={s.heroContent}>
            {/* Category badge */}
            <View style={s.categoryBadge}>
              <MaterialIcons name="emoji-events" size={14} color="#000" />
              <Text style={s.categoryBadgeText}>{categoryLabel(event.category).toUpperCase()}</Text>
            </View>

            {/* Title */}
            <Text style={s.heroTitle}>{event.title.toUpperCase()}</Text>

            {/* Date */}
            <View style={s.heroInfoRow}>
              <MaterialIcons name="calendar-today" size={16} color={LIME} />
              <Text style={s.heroInfoText}>{formatDateRange(event.startAt, event.endAt)}</Text>
            </View>

            {/* Location */}
            <TouchableOpacity
              style={s.heroInfoRow}
              onPress={() => openMaps(event.latitude, event.longitude, event.address)}
              activeOpacity={0.7}
            >
              <MaterialIcons name="location-on" size={16} color={LIME} />
              <Text style={s.heroInfoText}>{event.address}</Text>
            </TouchableOpacity>

            {/* CTA buttons */}
            <View style={s.heroCtas}>
              {!isFull ? (
                <TouchableOpacity
                  style={s.ctaPrimary}
                  onPress={() => router.push(`/events/${event.id}/register` as any)}
                >
                  <Text style={s.ctaPrimaryText}>S'INSCRIRE MAINTENANT</Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  style={s.ctaPrimary}
                  onPress={() => router.push(`/events/${event.id}/register` as any)}
                >
                  <Text style={s.ctaPrimaryText}>REJOINDRE LA LISTE D'ATTENTE</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity style={s.ctaSecondary}>
                <Text style={s.ctaSecondaryText}>CONSULTER LE RÈGLEMENT</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        <View style={s.body}>

          {/* ── BENTO INFO GRID ── */}
          <View style={s.bentoRow}>
            <View style={s.bentoCard}>
              <MaterialIcons name="signal-cellular-alt" size={28} color={LIME} />
              <View style={s.bentoBottom}>
                <Text style={s.bentoLabel}>NIVEAU REQUIS</Text>
                <Text style={s.bentoValue}>{LEVEL_LABELS[event.level as keyof typeof LEVEL_LABELS] ?? event.level}</Text>
              </View>
            </View>
            <View style={s.bentoCard}>
              <MaterialIcons name="groups" size={28} color={LIME} />
              <View style={s.bentoBottom}>
                <Text style={s.bentoLabel}>FORMAT</Text>
                <Text style={s.bentoValue}>
                  {ACTIVITY_LABELS[event.activityType as keyof typeof ACTIVITY_LABELS] ?? event.activityType} · {event.capacity} pl.
                </Text>
              </View>
            </View>
            <View style={s.bentoCard}>
              <MaterialIcons name="payments" size={28} color={LIME} />
              <View style={s.bentoBottom}>
                <Text style={s.bentoLabel}>FRAIS D'INSCRIPTION</Text>
                <Text style={s.bentoValue}>{formatPrice(event.price)}</Text>
              </View>
            </View>
          </View>

          {/* ── À PROPOS ── */}
          <View style={s.card}>
            <Text style={s.cardTitle}>À PROPOS DE L'ÉVÉNEMENT</Text>
            <Text style={s.cardBody}>{event.description}</Text>
            {event.requiresMedical && (
              <View style={s.bulletRow}>
                <MaterialIcons name="check-circle" size={18} color={LIME} />
                <Text style={s.bulletText}>Certificat médical obligatoire</Text>
              </View>
            )}
          </View>

          {/* ── LOCALISATION ── */}
          <View style={s.section}>
            <View style={s.sectionHeader}>
              <Text style={s.sectionTitle}>LOCALISATION DU COMPLEXE</Text>
              <TouchableOpacity
                style={s.mapsBtn}
                onPress={() => openMaps(event.latitude, event.longitude, event.address)}
              >
                <Text style={s.mapsBtnText}>OUVRIR DANS MAPS</Text>
                <MaterialIcons name="open-in-new" size={14} color={LIME} />
              </TouchableOpacity>
            </View>
            <View style={s.mapContainer}>
              <MapView
                style={s.map}
                initialRegion={{
                  latitude: event.latitude,
                  longitude: event.longitude,
                  latitudeDelta: 0.01,
                  longitudeDelta: 0.01,
                }}
                region={{ latitude: event.latitude, longitude: event.longitude, latitudeDelta: 0.01, longitudeDelta: 0.01 }}
              >
                <Marker coordinate={{ latitude: event.latitude, longitude: event.longitude }} title={event.title} />
                {event.routeGeoJson && (
                  <Polyline coordinates={geoJsonToLatLng(event.routeGeoJson)} strokeColor={LIME} strokeWidth={3} />
                )}
              </MapView>
            </View>
            <View style={s.transportRow}>
              <View style={s.transportItem}>
                <View style={s.transportIcon}>
                  <MaterialIcons name="directions-car" size={20} color={LIME} />
                </View>
                <View>
                  <Text style={s.transportTitle}>Parking Gratuit</Text>
                  <Text style={s.transportSub}>80 places disponibles</Text>
                </View>
              </View>
              <View style={s.transportItem}>
                <View style={s.transportIcon}>
                  <MaterialIcons name="train" size={20} color={LIME} />
                </View>
                <View>
                  <Text style={s.transportTitle}>Accès Transport</Text>
                  <Text style={s.transportSub}>Arrêt le plus proche</Text>
                </View>
              </View>
            </View>
          </View>

          {/* ── ORGANISATEUR ── */}
          {event.organizer && (
            <View style={s.card}>
              <Text style={s.metaLabel}>ORGANISATEUR</Text>
              <View style={s.orgRow}>
                <View style={s.orgAvatar}>
                  <MaterialIcons name="person" size={28} color={ON_SURFACE_VARIANT} />
                </View>
                <View style={s.orgInfo}>
                  <Text style={s.orgName}>{orgName}</Text>
                  <View style={s.orgBadgeRow}>
                    <MaterialIcons name="verified" size={14} color={LIME} />
                    <Text style={s.orgBadgeText}>Organisateur Certifié</Text>
                  </View>
                </View>
              </View>
              <TouchableOpacity
                style={s.contactBtn}
                accessibilityRole="button"
                accessibilityLabel="Contacter l'organisateur"
                onPress={() => router.push(`/messages/${event.organizer!.id}` as any)}
              >
                <MaterialIcons name="mail" size={18} color={ON_SURFACE} />
                <Text style={s.contactBtnText}>CONTACTER</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* ── MUR DE L'ÉVÉNEMENT ── */}
          <TouchableOpacity
            style={s.wallCard}
            onPress={() => router.push(`/events/${event.id}/wall` as any)}
            activeOpacity={0.8}
          >
            <View style={s.wallHeader}>
              <Text style={s.metaLabel}>MUR DE L'ÉVÉNEMENT</Text>
              <View style={s.liveBadge}>
                <Text style={s.liveText}>LIVE</Text>
                <View style={s.liveDot} />
              </View>
            </View>
            <View style={s.wallTeaser}>
              <MaterialIcons name="forum" size={22} color={LIME} />
              <Text style={s.wallTeaserText}>Voir les publications →</Text>
            </View>
          </TouchableOpacity>

          {/* ── DERNIÈRES PLACES ── */}
          <View style={s.placesCard}>
            <Text style={s.placesTitle}>Dernières Places</Text>
            <Text style={s.placesBody}>
              {isFull
                ? 'Cet événement est complet. Inscrivez-vous sur liste d\'attente.'
                : `Il reste ${event.placesLeft} place${event.placesLeft > 1 ? 's' : ''}. Ne manquez pas l'événement !`}
            </Text>
            <View style={s.progressWrap}>
              <View style={s.progressBar}>
                <View style={[s.progressFill, { width: `${fillPct}%` as any }]} />
              </View>
              <Text style={s.progressLabel}>{fillPct}% rempli</Text>
            </View>
            <TouchableOpacity
              style={s.placesBtn}
              onPress={() => router.push(`/events/${event.id}/register` as any)}
            >
              <Text style={s.placesBtnText}>
                {isFull ? 'LISTE D\'ATTENTE' : 'RÉSERVER MA PLACE'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* ── COMMUNAUTÉ ── */}
          <View style={s.communitySection}>
            <Text style={s.metaLabel}>COMMUNAUTÉ</Text>
            <View style={s.communityRow}>
              <TouchableOpacity
                style={s.communityBtn}
                onPress={() => router.push(`/events/${event.id}/wall` as any)}
              >
                <MaterialIcons name="forum" size={22} color={LIME} />
                <Text style={s.communityBtnLabel}>MUR</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={s.communityBtn}
                onPress={() => router.push(`/events/${event.id}/carpool` as any)}
              >
                <MaterialIcons name="directions-car" size={22} color={LIME} />
                <Text style={s.communityBtnLabel}>COVOITURAGE</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={s.communityBtn}
                onPress={() => router.push(`/events/${event.id}/training-pack` as any)}
              >
                <MaterialIcons name="fitness-center" size={22} color={LIME} />
                <Text style={s.communityBtnLabel}>PACK ENTRAÎN.</Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={{ height: 40 }} />
        </View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: BG },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: BG, gap: 16, padding: 24 },
  scroll: { flexGrow: 1 },
  errorText: { color: ON_SURFACE_VARIANT, fontSize: 14, textAlign: 'center' },
  backBtn: { paddingHorizontal: 24, paddingVertical: 10, borderRadius: 8, borderWidth: 1, borderColor: STROKE },
  backBtnText: { color: ON_SURFACE, fontWeight: '700' },

  hero: {
    minHeight: 320,
    backgroundColor: '#1a1a2e',
    justifyContent: 'space-between',
  },
  heroGradient: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 52,
    zIndex: 10,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroContent: {
    padding: 16,
    gap: 10,
    paddingBottom: 20,
  },
  categoryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    alignSelf: 'flex-start',
    backgroundColor: LIME,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 9999,
  },
  categoryBadgeText: { color: '#000', fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  heroTitle: {
    color: '#fff',
    fontSize: 26,
    fontWeight: '800',
    fontStyle: 'italic',
    lineHeight: 32,
    letterSpacing: -0.5,
  },
  heroInfoRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  heroInfoText: { color: ON_SURFACE_VARIANT, fontSize: 13, flex: 1, lineHeight: 18 },
  heroCtas: { gap: 8, marginTop: 4 },
  ctaPrimary: {
    backgroundColor: LIME,
    borderRadius: 9999,
    paddingVertical: 13,
    alignItems: 'center',
  },
  ctaPrimaryText: { color: '#000', fontSize: 12, fontWeight: '800', letterSpacing: 0.8 },
  ctaSecondary: {
    borderWidth: 1.5,
    borderColor: LIME,
    borderRadius: 9999,
    paddingVertical: 12,
    alignItems: 'center',
  },
  ctaSecondaryText: { color: LIME, fontSize: 12, fontWeight: '800', letterSpacing: 0.8 },

  body: { padding: 16, gap: 16 },

  bentoRow: { flexDirection: 'row', gap: 8 },
  bentoCard: {
    flex: 1,
    height: 120,
    backgroundColor: SURFACE,
    borderWidth: 1,
    borderColor: STROKE,
    borderRadius: 12,
    padding: 12,
    justifyContent: 'space-between',
  },
  bentoBottom: { gap: 2 },
  bentoLabel: { color: ON_SURFACE_VARIANT, fontSize: 9, fontWeight: '700', letterSpacing: 0.5, textTransform: 'uppercase' },
  bentoValue: { color: ON_SURFACE, fontSize: 12, fontWeight: '600', lineHeight: 16 },

  card: {
    backgroundColor: SURFACE_LOW,
    borderWidth: 1,
    borderColor: STROKE,
    borderRadius: 12,
    padding: 16,
    gap: 12,
  },
  cardTitle: {
    color: ON_SURFACE,
    fontSize: 16,
    fontWeight: '700',
    fontStyle: 'italic',
    textTransform: 'uppercase',
    letterSpacing: -0.3,
  },
  cardBody: { color: ON_SURFACE_VARIANT, fontSize: 14, lineHeight: 22 },
  bulletRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  bulletText: { color: ON_SURFACE, fontSize: 13, flex: 1 },

  section: { gap: 12 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { color: ON_SURFACE, fontSize: 14, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },
  mapsBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  mapsBtnText: { color: LIME, fontSize: 11, fontWeight: '700', letterSpacing: 0.5 },
  mapContainer: { height: 200, borderRadius: 12, overflow: 'hidden', borderWidth: 1, borderColor: STROKE },
  map: { flex: 1 },
  transportRow: { flexDirection: 'row', gap: 12 },
  transportItem: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  transportIcon: {
    width: 40,
    height: 40,
    backgroundColor: SURFACE,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: STROKE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  transportTitle: { color: ON_SURFACE, fontSize: 12, fontWeight: '600' },
  transportSub: { color: ON_SURFACE_VARIANT, fontSize: 11, marginTop: 1 },

  metaLabel: { color: ON_SURFACE_VARIANT, fontSize: 10, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase' },
  orgRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  orgAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 2,
    borderColor: LIME,
    backgroundColor: SURFACE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  orgInfo: { flex: 1, gap: 4 },
  orgName: { color: ON_SURFACE, fontSize: 16, fontWeight: '600' },
  orgBadgeRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  orgBadgeText: { color: LIME, fontSize: 12 },
  contactBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: STROKE,
  },
  contactBtnText: { color: ON_SURFACE, fontSize: 11, fontWeight: '700', letterSpacing: 0.5 },

  wallCard: {
    backgroundColor: SURFACE_LOW,
    borderWidth: 1,
    borderColor: STROKE,
    borderRadius: 12,
    overflow: 'hidden',
  },
  wallHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: STROKE,
  },
  liveBadge: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  liveText: { color: LIME, fontSize: 11, fontWeight: '800', letterSpacing: 0.5 },
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: LIME },
  wallTeaser: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 16,
  },
  wallTeaserText: { color: ON_SURFACE, fontSize: 14, fontWeight: '500' },

  placesCard: {
    backgroundColor: PRIMARY_CONTAINER,
    borderRadius: 12,
    padding: 16,
    gap: 12,
  },
  placesTitle: { color: '#000', fontSize: 20, fontWeight: '800', fontStyle: 'italic' },
  placesBody: { color: '#283500', fontSize: 13, lineHeight: 20 },
  progressWrap: { gap: 6 },
  progressBar: {
    width: '100%',
    height: 8,
    backgroundColor: 'rgba(0,0,0,0.15)',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: { height: '100%', backgroundColor: '#000', borderRadius: 4 },
  progressLabel: { color: '#283500', fontSize: 11, fontWeight: '700', textAlign: 'right' },
  placesBtn: {
    backgroundColor: BG,
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
  },
  placesBtnText: { color: '#fff', fontSize: 13, fontWeight: '800', letterSpacing: 0.8 },

  communitySection: { gap: 10 },
  communityRow: { flexDirection: 'row', gap: 10 },
  communityBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 16,
    backgroundColor: SURFACE,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: STROKE,
  },
  communityBtnLabel: { color: ON_SURFACE, fontSize: 9, fontWeight: '800', letterSpacing: 0.8, textTransform: 'uppercase' },
});
