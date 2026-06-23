import { useEffect, useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Typography, kineticTokens } from '@pulsepass/ui';
import { MaterialIcons } from '@expo/vector-icons';
import { type Event, CATEGORY_LABELS, LEVEL_LABELS, ACTIVITY_LABELS } from '../../types/events';
import { apiClient } from '../../lib/auth';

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
  if (price === 0) return 'Gratuit – Réservé aux membres';
  return `${(price / 100).toFixed(2)} € / Participant`;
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

export default function EventDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [event, setEvent] = useState<Event | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    apiClient<Event>(`/events/${id}`)
      .then(setEvent)
      .catch(() => setError('Événement introuvable.'))
      .finally(() => setLoading(false));
  }, [id]);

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
        <Typography variant="body" style={styles.errorText}>{error ?? 'Événement introuvable.'}</Typography>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Typography variant="label" style={styles.backBtnText}>Retour</Typography>
        </TouchableOpacity>
      </View>
    );
  }

  const isFull = event.placesLeft === 0 || event.status === 'FULL';

  return (
    <View style={styles.container}>
      {/* Back button */}
      <TouchableOpacity style={styles.topBack} onPress={() => router.back()}>
        <MaterialIcons name="arrow-back" size={24} color={kineticTokens.colors['on-surface']} />
      </TouchableOpacity>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Cover image area */}
        <View style={styles.cover}>
          <MaterialIcons name="landscape" size={48} color={kineticTokens.colors['on-surface-variant']} />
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
          </View>

          {/* Title */}
          <Typography variant="headline" style={styles.title}>{event.title}</Typography>

          {/* Date */}
          <View style={styles.infoRow}>
            <MaterialIcons name="calendar-today" size={18} color={kineticTokens.colors['primary-container']} />
            <Typography variant="body" style={styles.infoText}>
              {formatDateRange(event.startAt, event.endAt)}
            </Typography>
          </View>

          {/* Location */}
          <View style={styles.infoRow}>
            <MaterialIcons name="location-on" size={18} color={kineticTokens.colors['primary-container']} />
            <Typography variant="body" style={styles.infoText}>{event.address}</Typography>
          </View>

          {/* Divider */}
          <View style={styles.divider} />

          {/* Structured info grid */}
          <View style={styles.infoGrid}>
            <View style={styles.infoGridItem}>
              <MaterialIcons name="monitor" size={20} color={kineticTokens.colors['on-surface-variant']} />
              <Typography variant="label" style={styles.infoGridLabel}>Niveau requis</Typography>
              <Typography variant="body" style={styles.infoGridValue}>
                {LEVEL_LABELS[event.level]}
              </Typography>
            </View>
            <View style={styles.infoGridItem}>
              <MaterialIcons name="sports" size={20} color={kineticTokens.colors['on-surface-variant']} />
              <Typography variant="label" style={styles.infoGridLabel}>Activité</Typography>
              <Typography variant="body" style={styles.infoGridValue}>
                {ACTIVITY_LABELS[event.activityType]}
              </Typography>
            </View>
            <View style={styles.infoGridItem}>
              <MaterialIcons name="payments" size={20} color={kineticTokens.colors['on-surface-variant']} />
              <Typography variant="label" style={styles.infoGridLabel}>Frais</Typography>
              <Typography variant="body" style={styles.infoGridValue}>
                {formatPrice(event.price)}
              </Typography>
            </View>
            <View style={styles.infoGridItem}>
              <MaterialIcons name="groups" size={20} color={kineticTokens.colors['on-surface-variant']} />
              <Typography variant="label" style={styles.infoGridLabel}>Places</Typography>
              <Typography
                variant="body"
                style={[styles.infoGridValue, isFull && { color: '#FF6B42' }]}
              >
                {isFull ? 'COMPLET' : `${event.placesLeft} / ${event.capacity}`}
              </Typography>
            </View>
          </View>

          <View style={styles.divider} />

          {/* Description */}
          <Typography variant="title" style={styles.sectionTitle}>À propos de l'événement</Typography>
          <Typography variant="body" style={styles.description}>{event.description}</Typography>

          {/* Map placeholder — Sprint 3 : Mapbox */}
          <View style={styles.divider} />
          <Typography variant="title" style={styles.sectionTitle}>Localisation</Typography>
          <View style={styles.mapPlaceholder}>
            <MaterialIcons name="map" size={32} color={kineticTokens.colors['on-surface-variant']} />
            <Typography variant="label" style={styles.mapPlaceholderText}>
              Carte disponible en Sprint 3 (Mapbox)
            </Typography>
          </View>

          {/* Bottom spacing for sticky CTA */}
          <View style={{ height: 100 }} />
        </View>
      </ScrollView>

      {/* Sticky CTA */}
      <View style={styles.stickyFooter}>
        <TouchableOpacity
          style={[styles.ctaBtn, isFull && styles.ctaBtnDisabled]}
          disabled={isFull}
          onPress={() => router.push(`/events/${event.id}/register` as never)}
        >
          <Typography variant="label" style={styles.ctaBtnText}>
            {isFull ? 'COMPLET — LISTE D\'ATTENTE' : 'S\'INSCRIRE MAINTENANT'}
          </Typography>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: kineticTokens.colors.background,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: kineticTokens.colors.background,
    gap: 16,
    padding: 24,
  },
  errorText: {
    color: kineticTokens.colors['on-surface-variant'],
    textAlign: 'center',
  },
  backBtn: {
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: kineticTokens.colors['outline-variant'],
  },
  backBtnText: {
    color: kineticTokens.colors['on-surface'],
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  topBack: {
    position: 'absolute',
    top: 56,
    left: 16,
    zIndex: 10,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: kineticTokens.colors['surface-container'],
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    flexGrow: 1,
  },
  cover: {
    height: 220,
    backgroundColor: kineticTokens.colors['surface-container-high'],
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    padding: 20,
    gap: 12,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  pill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 9999,
  },
  pillText: {
    color: '#000',
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  title: {
    color: kineticTokens.colors['on-surface'],
    fontSize: 22,
    fontWeight: '700',
    lineHeight: 30,
    marginTop: 4,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  infoText: {
    color: kineticTokens.colors['on-surface-variant'],
    fontSize: 14,
    flex: 1,
    lineHeight: 20,
  },
  divider: {
    height: 1,
    backgroundColor: kineticTokens.colors['surface-container-high'],
    marginVertical: 8,
  },
  infoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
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
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  infoGridValue: {
    color: kineticTokens.colors['on-surface'],
    fontSize: 14,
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
  mapPlaceholder: {
    height: 180,
    backgroundColor: kineticTokens.colors['surface-container'],
    borderRadius: 8,
    borderWidth: 1,
    borderColor: kineticTokens.colors['surface-container-high'],
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  mapPlaceholderText: {
    color: kineticTokens.colors['on-surface-variant'],
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.3,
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
    backgroundColor: kineticTokens.colors['primary-container'],
    borderRadius: 8,
    paddingVertical: 16,
    alignItems: 'center',
  },
  ctaBtnDisabled: {
    backgroundColor: kineticTokens.colors['surface-container-high'],
  },
  ctaBtnText: {
    color: '#000',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
});
