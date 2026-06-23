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
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Typography, kineticTokens } from '@pulsepass/ui';
import { MaterialIcons } from '@expo/vector-icons';
import { MapView, Marker, Polyline, type LatLng } from '../../../components/MapView';
import { type Event, CATEGORY_LABELS, LEVEL_LABELS, ACTIVITY_LABELS } from '../../../types/events';
import { api } from '../../../lib/api';

import type { EventDetail } from './types';

// ─── Types ──────────────────────────────────────────────────────────────────

interface GeoJsonLineString {
  type: 'LineString';
  coordinates: [number, number][];
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatDateRange(startAt: string, endAt: string) {
  const start = new Date(startAt);
  const end = new Date(endAt);
  const sameDay = start.toDateString() === end.toDateString();
  const dateOpts: Intl.DateTimeFormatOptions = {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  };
  const timeOpts: Intl.DateTimeFormatOptions = { hour: '2-digit', minute: '2-digit' };

  if (sameDay) {
    return `${start.toLocaleDateString('fr-FR', dateOpts)}\n${start.toLocaleTimeString('fr-FR', timeOpts)} – ${end.toLocaleTimeString('fr-FR', timeOpts)}`;
  }
  return `${start.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })} – ${end.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}`;
}

function formatPrice(price: number) {
  if (price === 0) return 'Gratuit – Membres';
  return `${(price / 100).toFixed(2)} € / pers.`;
}

function levelColor(level: string) {
  if (level === 'EXPERT') return '#FF6B42';
  if (level === 'INTERMEDIATE') return '#0072EE';
  return '#297E2D';
}

function categoryColor(category: string) {
  return category === 'OFFICIAL_COMPETITION'
    ? kineticTokens.colors['primary-container']
    : '#0072EE';
}

function openDirections(lat: number, lng: number, label: string) {
  const url = Platform.select({
    ios: `maps://app?daddr=${lat},${lng}&q=${encodeURIComponent(label)}`,
    android: `geo:${lat},${lng}?q=${encodeURIComponent(label)}`,
    default: `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`,
  });
  if (url) Linking.openURL(url).catch(() => null);
}

function geoJsonToLatLng(geojson: GeoJsonLineString): LatLng[] {
  return geojson.coordinates.map(([lng, lat]) => ({ latitude: lat, longitude: lng }));
}

// ─── OrganizerCard ───────────────────────────────────────────────────────────

function OrganizerCard({ organizer }: { organizer: NonNullable<Event['organizer']> }) {
  const name =
    [organizer.firstName, organizer.lastName].filter(Boolean).join(' ') || 'Organisateur';
  const isPartner = organizer.role === 'PARTNER';
  const isAdmin = organizer.role === 'ADMIN';

  return (
    <View style={orgStyles.card}>
      <View style={orgStyles.avatar}>
        <MaterialIcons name="person" size={24} color={kineticTokens.colors['on-surface-variant']} />
      </View>
      <View style={orgStyles.info}>
        <Typography variant="label" style={orgStyles.name}>
          {name}
        </Typography>
        <View style={orgStyles.badgeRow}>
          {isPartner && (
            <View style={orgStyles.badge}>
              <Typography variant="label" style={orgStyles.badgeText}>
                PARTENAIRE
              </Typography>
            </View>
          )}
          {isAdmin && (
            <View style={[orgStyles.badge, { backgroundColor: '#FF6B42' }]}>
              <Typography variant="label" style={orgStyles.badgeText}>
                ADMIN
              </Typography>
            </View>
          )}
        </View>
      </View>
      <MaterialIcons name="verified" size={18} color={kineticTokens.colors['primary-container']} />
    </View>
  );
}

const orgStyles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: kineticTokens.colors['surface-container'],
    borderRadius: 8,
    borderWidth: 1,
    borderColor: kineticTokens.colors['surface-container-high'],
    padding: 14,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: kineticTokens.colors['surface-container-high'],
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: { flex: 1, gap: 4 },
  name: { color: kineticTokens.colors['on-surface'], fontSize: 14, fontWeight: '700' },
  badgeRow: { flexDirection: 'row', gap: 4 },
  badge: {
    backgroundColor: kineticTokens.colors['primary-container'],
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  badgeText: { color: '#000', fontSize: 8, fontWeight: '800', letterSpacing: 0.5 },
});

// ─── EventMap ────────────────────────────────────────────────────────────────

function EventMap({
  latitude,
  longitude,
  title,
  routeGeoJson,
}: {
  latitude: number;
  longitude: number;
  title: string;
  routeGeoJson: GeoJsonLineString | null;
}) {
  return (
    <View style={mapStyles.container}>
      <MapView
        style={mapStyles.map}
        initialRegion={{
          latitude,
          longitude,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        }}
      >
        <Marker coordinate={{ latitude, longitude }} title={title} />
        {routeGeoJson && (
          <Polyline
            coordinates={geoJsonToLatLng(routeGeoJson)}
            strokeColor={kineticTokens.colors['primary-container']}
            strokeWidth={3}
          />
        )}
      </MapView>
    </View>
  );
}

const mapStyles = StyleSheet.create({
  container: {
    height: 200,
    borderRadius: 8,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: kineticTokens.colors['surface-container-high'],
  },
  map: { flex: 1 },
});

// ─── Main Screen ─────────────────────────────────────────────────────────────

export default function EventDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [event, setEvent] = useState<EventDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    (api.get(`/events/${id}`) as Promise<EventDetail>)
      .then(setEvent)
      .catch(() => setError('Événement introuvable.'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleShare = useCallback(async () => {
    if (!event) return;
    await Share.share({
      title: event.title,
      message: `${event.title}\n${event.address}\n${new Date(event.startAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}`,
    });
  }, [event]);

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={kineticTokens.colors['primary-container']} size="large" />
      </View>
    );
  }

  if (error || !event) {
    return (
      <View style={styles.centered}>
        <MaterialIcons name="error-outline" size={48} color={kineticTokens.colors['error']} />
        <Typography variant="body" style={styles.errorText}>
          {error ?? 'Événement introuvable.'}
        </Typography>
        <TouchableOpacity onPress={() => router.back()} style={styles.secondaryBtn}>
          <Typography variant="label" style={styles.secondaryBtnText}>
            Retour
          </Typography>
        </TouchableOpacity>
      </View>
    );
  }

  const isFull = event.placesLeft === 0 || event.status === 'FULL';

  return (
    <View style={styles.container}>
      {/* Header controls: back + share */}
      <View style={styles.headerControls}>
        <TouchableOpacity style={styles.iconBtn} onPress={() => router.back()}>
          <MaterialIcons name="arrow-back" size={22} color={kineticTokens.colors['on-surface']} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.iconBtn} onPress={handleShare}>
          <MaterialIcons name="share" size={22} color={kineticTokens.colors['on-surface']} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Cover */}
        <View style={styles.cover}>
          <View style={styles.coverOverlay} />
          <MaterialIcons
            name="landscape"
            size={48}
            color={kineticTokens.colors['on-surface-variant']}
          />
          {event.status === 'FULL' && (
            <View style={styles.fullBanner}>
              <Typography variant="label" style={styles.fullBannerText}>
                COMPLET
              </Typography>
            </View>
          )}
        </View>

        <View style={styles.content}>
          {/* Badges */}
          <View style={styles.badgeRow}>
            <View style={[styles.pill, { backgroundColor: categoryColor(event.category) }]}>
              <Typography variant="label" style={styles.pillText}>
                {CATEGORY_LABELS[event.category].toUpperCase()}
              </Typography>
            </View>
            <View style={[styles.pill, { backgroundColor: levelColor(event.level) }]}>
              <Typography variant="label" style={styles.pillText}>
                {LEVEL_LABELS[event.level].toUpperCase()}
              </Typography>
            </View>
            <View
              style={[
                styles.pill,
                { backgroundColor: kineticTokens.colors['surface-container-high'] },
              ]}
            >
              <Typography
                variant="label"
                style={[styles.pillText, { color: kineticTokens.colors['on-surface-variant'] }]}
              >
                {ACTIVITY_LABELS[event.activityType].toUpperCase()}
              </Typography>
            </View>
          </View>

          {/* Title */}
          <Typography variant="headline" style={styles.title}>
            {event.title}
          </Typography>

          {/* Date */}
          <View style={styles.infoRow}>
            <MaterialIcons
              name="calendar-today"
              size={18}
              color={kineticTokens.colors['primary-container']}
            />
            <Typography variant="body" style={styles.infoText}>
              {formatDateRange(event.startAt, event.endAt)}
            </Typography>
          </View>

          {/* Address — tap to open maps */}
          <TouchableOpacity
            style={styles.infoRow}
            onPress={() => openDirections(event.latitude, event.longitude, event.address)}
            activeOpacity={0.7}
          >
            <MaterialIcons
              name="location-on"
              size={18}
              color={kineticTokens.colors['primary-container']}
            />
            <Typography variant="body" style={[styles.infoText, styles.linkText]}>
              {event.address}
            </Typography>
          </TouchableOpacity>

          {/* Medical note */}
          {event.requiresMedical && (
            <View style={styles.medicalBanner}>
              <MaterialIcons name="medical-services" size={16} color="#FF6B42" />
              <Typography variant="label" style={styles.medicalText}>
                Certificat médical obligatoire
              </Typography>
            </View>
          )}

          <View style={styles.divider} />

          {/* Info grid: 4 items */}
          <View style={styles.infoGrid}>
            <View style={styles.infoGridItem}>
              <MaterialIcons
                name="signal-cellular-alt"
                size={20}
                color={kineticTokens.colors['primary-container']}
              />
              <Typography variant="label" style={styles.infoGridLabel}>
                NIVEAU
              </Typography>
              <Typography variant="body" style={styles.infoGridValue}>
                {LEVEL_LABELS[event.level]}
              </Typography>
            </View>
            <View style={styles.infoGridItem}>
              <MaterialIcons
                name="payments"
                size={20}
                color={kineticTokens.colors['primary-container']}
              />
              <Typography variant="label" style={styles.infoGridLabel}>
                FRAIS
              </Typography>
              <Typography
                variant="body"
                style={[styles.infoGridValue, event.price === 0 && { color: '#297E2D' }]}
              >
                {formatPrice(event.price)}
              </Typography>
            </View>
            <View style={styles.infoGridItem}>
              <MaterialIcons
                name="groups"
                size={20}
                color={kineticTokens.colors['primary-container']}
              />
              <Typography variant="label" style={styles.infoGridLabel}>
                PLACES
              </Typography>
              <Typography
                variant="body"
                style={[styles.infoGridValue, isFull && { color: '#FF6B42' }]}
              >
                {isFull ? 'COMPLET' : `${event.placesLeft} / ${event.capacity}`}
              </Typography>
            </View>
            <View style={styles.infoGridItem}>
              <MaterialIcons
                name="hourglass-bottom"
                size={20}
                color={kineticTokens.colors['primary-container']}
              />
              <Typography variant="label" style={styles.infoGridLabel}>
                LISTE D'ATTENTE
              </Typography>
              <Typography variant="body" style={styles.infoGridValue}>
                {event.waitlistCount > 0 ? `${event.waitlistCount} en attente` : 'Vide'}
              </Typography>
            </View>
          </View>

          <View style={styles.divider} />

          {/* Description */}
          <Typography variant="title" style={styles.sectionTitle}>
            À propos
          </Typography>
          <Typography variant="body" style={styles.description}>
            {event.description}
          </Typography>

          <View style={styles.divider} />

          {/* Organizer */}
          {event.organizer && (
            <>
              <Typography variant="title" style={styles.sectionTitle}>
                Organisateur
              </Typography>
              <OrganizerCard organizer={event.organizer} />
            </>
          )}

          <View style={styles.divider} />

          {/* Map */}
          <View style={styles.sectionHeader}>
            <Typography variant="title" style={styles.sectionTitle}>
              Localisation
            </Typography>
            <TouchableOpacity
              style={styles.directionsBtn}
              onPress={() => openDirections(event.latitude, event.longitude, event.address)}
            >
              <MaterialIcons name="directions" size={14} color="#000" />
              <Typography variant="label" style={styles.directionsBtnText}>
                ITINÉRAIRE
              </Typography>
            </TouchableOpacity>
          </View>

          <EventMap
            latitude={event.latitude}
            longitude={event.longitude}
            title={event.title}
            routeGeoJson={event.routeGeoJson}
          />

          {event.routeGeoJson && (
            <View style={styles.routeNote}>
              <MaterialIcons
                name="route"
                size={14}
                color={kineticTokens.colors['primary-container']}
              />
              <Typography variant="label" style={styles.routeNoteText}>
                Tracé GPS du parcours disponible
              </Typography>
            </View>
          )}

          {/* Community section */}
          <View style={styles.communitySection}>
            <Typography variant="label" style={styles.communitySectionTitle}>
              COMMUNAUTÉ
            </Typography>
            <View style={styles.communityButtons}>
              <TouchableOpacity
                style={styles.communityBtn}
                onPress={() => router.push(`/events/${event.id}/wall` as never)}
              >
                <MaterialIcons
                  name="forum"
                  size={22}
                  color={kineticTokens.colors['primary-container']}
                />
                <Typography variant="label" style={styles.communityBtnLabel}>
                  MUR
                </Typography>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.communityBtn}
                onPress={() => router.push(`/events/${event.id}/carpool` as never)}
              >
                <MaterialIcons
                  name="directions-car"
                  size={22}
                  color={kineticTokens.colors['primary-container']}
                />
                <Typography variant="label" style={styles.communityBtnLabel}>
                  COVOITURAGE
                </Typography>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.communityBtn}
                onPress={() => router.push(`/events/${event.id}/training-pack` as never)}
              >
                <MaterialIcons
                  name="fitness-center"
                  size={22}
                  color={kineticTokens.colors['primary-container']}
                />
                <Typography variant="label" style={styles.communityBtnLabel}>
                  PACK ENTRAÎNEMENT
                </Typography>
              </TouchableOpacity>
            </View>
          </View>

          {/* Bottom spacing for sticky CTA */}
          <View style={{ height: 110 }} />
        </View>
      </ScrollView>

      {/* Sticky CTA */}
      <View style={styles.stickyFooter}>
        {isFull ? (
          <TouchableOpacity
            style={[styles.ctaBtn, styles.ctaBtnWaitlist]}
            onPress={() => router.push(`/events/${event.id}/register` as never)}
          >
            <MaterialIcons
              name="notifications"
              size={16}
              color={kineticTokens.colors['on-surface']}
            />
            <Typography
              variant="label"
              style={[styles.ctaBtnText, { color: kineticTokens.colors['on-surface'] }]}
            >
              REJOINDRE LA LISTE D'ATTENTE
            </Typography>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={styles.ctaBtn}
            onPress={() => router.push(`/events/${event.id}/register` as never)}
          >
            <Typography variant="label" style={styles.ctaBtnText}>
              S'INSCRIRE MAINTENANT
            </Typography>
            <MaterialIcons name="arrow-forward" size={16} color="#000" />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: kineticTokens.colors.background },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: kineticTokens.colors.background,
    gap: 16,
    padding: 24,
  },
  errorText: { color: kineticTokens.colors['on-surface-variant'], textAlign: 'center' },

  headerControls: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 56,
    zIndex: 10,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: kineticTokens.colors['surface-container'],
    alignItems: 'center',
    justifyContent: 'center',
  },

  scroll: { flexGrow: 1 },

  cover: {
    height: 220,
    backgroundColor: kineticTokens.colors['surface-container-high'],
    alignItems: 'center',
    justifyContent: 'center',
  },
  coverOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.25)',
  },
  fullBanner: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    backgroundColor: '#93000a',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 4,
  },
  fullBannerText: { color: '#fff', fontSize: 10, fontWeight: '800', letterSpacing: 1 },

  content: { padding: 20, gap: 14 },

  badgeRow: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  pill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 9999 },
  pillText: { color: '#000', fontSize: 9, fontWeight: '700', letterSpacing: 0.8 },

  title: {
    color: kineticTokens.colors['on-surface'],
    fontSize: 22,
    fontWeight: '700',
    lineHeight: 30,
  },

  infoRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  infoText: {
    color: kineticTokens.colors['on-surface-variant'],
    fontSize: 14,
    flex: 1,
    lineHeight: 20,
  },
  linkText: { color: kineticTokens.colors['primary-container'], textDecorationLine: 'underline' },

  medicalBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255,107,66,0.12)',
    borderRadius: 6,
    padding: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,107,66,0.3)',
  },
  medicalText: { color: '#FF6B42', fontSize: 12, fontWeight: '700' },

  divider: {
    height: 1,
    backgroundColor: kineticTokens.colors['surface-container-high'],
    marginVertical: 2,
  },

  infoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  infoGridItem: {
    width: '47%',
    backgroundColor: kineticTokens.colors['surface-container'],
    borderRadius: 8,
    borderWidth: 1,
    borderColor: kineticTokens.colors['surface-container-high'],
    padding: 12,
    gap: 4,
  },
  infoGridLabel: {
    color: kineticTokens.colors['on-surface-variant'],
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  infoGridValue: {
    color: kineticTokens.colors['on-surface'],
    fontSize: 13,
    fontWeight: '600',
  },

  sectionTitle: {
    color: kineticTokens.colors['on-surface'],
    fontSize: 16,
    fontWeight: '700',
  },
  description: {
    color: kineticTokens.colors['on-surface-variant'],
    fontSize: 14,
    lineHeight: 22,
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  directionsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: kineticTokens.colors['primary-container'],
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
  },
  directionsBtnText: { color: '#000', fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },

  routeNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
  },
  routeNoteText: {
    color: kineticTokens.colors['primary-container'],
    fontSize: 11,
    fontWeight: '600',
  },

  stickyFooter: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
    paddingBottom: 32,
    backgroundColor: kineticTokens.colors['surface-container'],
    borderTopWidth: 1,
    borderTopColor: kineticTokens.colors['surface-container-high'],
  },
  ctaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: kineticTokens.colors['primary-container'],
    borderRadius: 8,
    paddingVertical: 16,
  },
  ctaBtnWaitlist: {
    backgroundColor: kineticTokens.colors['surface-container-high'],
    borderWidth: 1,
    borderColor: kineticTokens.colors['surface-container-high'],
  },
  ctaBtnText: { color: '#000', fontSize: 13, fontWeight: '800', letterSpacing: 0.8 },

  secondaryBtn: {
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: kineticTokens.colors['surface-container-high'],
  },
  secondaryBtnText: {
    color: kineticTokens.colors['on-surface'],
    fontWeight: '700',
    letterSpacing: 0.5,
  },

  communitySection: { paddingHorizontal: 20, paddingTop: 24, gap: 10 },
  communitySectionTitle: {
    color: kineticTokens.colors['on-surface-variant'],
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  communityButtons: { flexDirection: 'row', gap: 10 },
  communityBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 16,
    backgroundColor: kineticTokens.colors['surface-container'],
    borderRadius: 10,
    borderWidth: 1,
    borderColor: kineticTokens.colors['surface-container-high'],
  },
  communityBtnLabel: {
    color: kineticTokens.colors['on-surface'],
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
});
