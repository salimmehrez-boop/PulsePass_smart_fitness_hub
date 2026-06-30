import { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  FlatList,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { AppHeader } from '../../components/AppHeader';
import * as Location from 'expo-location';
import { MapView, Marker, Callout, type Region, type MapViewRef } from '../../components/MapView';
import { Card, Typography, kineticTokens } from '@pulsepass/ui';
import { type Facility, type FacilityActivityType } from '../../lib/auth';
import { syncFacilities } from '../../lib/offlineApi';

const ACTIVITIES: { value: FacilityActivityType; label: string }[] = [
  { value: 'YOGA', label: 'Yoga' },
  { value: 'PADEL', label: 'Padel' },
  { value: 'SWIMMING', label: 'Natation' },
  { value: 'CROSSFIT', label: 'CrossFit' },
  { value: 'RUNNING', label: 'Running' },
  { value: 'PILATES', label: 'Pilates' },
  { value: 'MUSCULATION', label: 'Musculation' },
  { value: 'BOXING', label: 'Boxe' },
  { value: 'DANCE', label: 'Danse' },
];

const PARIS = { latitude: 48.8566, longitude: 2.3522 };
const DEFAULT_REGION: Region = {
  ...PARIS,
  latitudeDelta: 0.12,
  longitudeDelta: 0.12,
};

type ViewMode = 'list' | 'map';

export default function ExploreScreen() {
  const router = useRouter();
  const mapRef = useRef<MapViewRef>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [activity, setActivity] = useState<FacilityActivityType | null>(null);
  const [maxCredits, setMaxCredits] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);

  const loadFacilities = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const data = await syncFacilities({
        activity: activity ?? undefined,
        maxCredits: maxCredits ? Number(maxCredits) : undefined,
        lat: userLocation?.lat ?? PARIS.latitude,
        lng: userLocation?.lng ?? PARIS.longitude,
        maxDistanceKm: 20,
        limit: 30,
      });
      setFacilities(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Impossible de charger les salles.');
    } finally {
      setIsLoading(false);
    }
  }, [activity, maxCredits, userLocation]);

  useEffect(() => {
    Location.requestForegroundPermissionsAsync()
      .then(({ status }) => {
        if (status === 'granted') {
          return Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        }
        return null;
      })
      .then(pos => {
        if (pos) {
          setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadFacilities();
  }, [loadFacilities]);

  function centerOnUser() {
    if (!userLocation || !mapRef.current) return;
    mapRef.current.animateToRegion(
      {
        latitude: userLocation.lat,
        longitude: userLocation.lng,
        latitudeDelta: 0.05,
        longitudeDelta: 0.05,
      },
      500
    );
  }

  const filterBar = (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filters}>
      <TouchableOpacity
        onPress={() => setActivity(null)}
        style={[styles.filterChip, activity === null && styles.filterChipActive]}
      >
        <Typography
          variant="caption"
          color={
            activity === null
              ? kineticTokens.colors['on-primary']
              : kineticTokens.colors['on-surface']
          }
        >
          Tous
        </Typography>
      </TouchableOpacity>
      {ACTIVITIES.map(item => (
        <TouchableOpacity
          key={item.value}
          onPress={() => setActivity(item.value)}
          style={[styles.filterChip, activity === item.value && styles.filterChipActive]}
        >
          <Typography
            variant="caption"
            color={
              activity === item.value
                ? kineticTokens.colors['on-primary']
                : kineticTokens.colors['on-surface']
            }
          >
            {item.label}
          </Typography>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );

  return (
    <View style={styles.container}>
      <AppHeader title="Explorer" />
      {/* View toggle */}
      <View style={styles.header}>
        <View style={styles.viewToggle}>
          <TouchableOpacity
            style={[styles.toggleBtn, viewMode === 'list' && styles.toggleBtnActive]}
            onPress={() => setViewMode('list')}
          >
            <Typography
              variant="label"
              color={
                viewMode === 'list'
                  ? kineticTokens.colors['on-primary']
                  : kineticTokens.colors['on-surface-variant']
              }
            >
              Liste
            </Typography>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.toggleBtn, viewMode === 'map' && styles.toggleBtnActive]}
            onPress={() => setViewMode('map')}
          >
            <Typography
              variant="label"
              color={
                viewMode === 'map'
                  ? kineticTokens.colors['on-primary']
                  : kineticTokens.colors['on-surface-variant']
              }
            >
              Carte
            </Typography>
          </TouchableOpacity>
        </View>
      </View>

      {/* Filters */}
      <View style={styles.filtersContainer}>
        {filterBar}
        {viewMode === 'list' && (
          <TextInput
            style={styles.input}
            placeholder="Crédits max"
            placeholderTextColor={kineticTokens.colors['on-surface-variant']}
            keyboardType="number-pad"
            value={maxCredits}
            onChangeText={setMaxCredits}
          />
        )}
      </View>

      {/* Content */}
      {viewMode === 'list' ? (
        <FlatList
          data={isLoading ? [] : facilities}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.listContent}
          ListHeaderComponent={
            <>
              {isLoading && (
                <ActivityIndicator color={kineticTokens.colors.primary} style={styles.loader} />
              )}
              {error && (
                <Typography variant="caption" color={kineticTokens.colors.error}>
                  {error}
                </Typography>
              )}
            </>
          }
          renderItem={({ item: facility }) => (
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={`Voir la salle ${facility.name}`}
              onPress={() =>
                router.push({ pathname: '/facility/[id]', params: { id: facility.id } })
              }
            >
              <Card style={styles.facilityCard}>
                <View style={styles.row}>
                  <Typography variant="title">{facility.name}</Typography>
                  <Typography variant="label" color={kineticTokens.colors.primary}>
                    {facility.minCredits ?? '-'} CR
                  </Typography>
                </View>
                <Typography variant="body">
                  {facility.activities.join(' • ')} • {facility.distanceKm?.toFixed(1) ?? '-'} km
                </Typography>
                <Typography variant="caption" color={kineticTokens.colors['on-surface-variant']}>
                  {facility.address}
                </Typography>
              </Card>
            </TouchableOpacity>
          )}
          ItemSeparatorComponent={() => <View style={{ height: kineticTokens.spacing.md }} />}
        />
      ) : (
        <View style={styles.mapContainer}>
          <MapView
            ref={mapRef}
            style={styles.map}
            initialRegion={
              userLocation
                ? {
                    latitude: userLocation.lat,
                    longitude: userLocation.lng,
                    latitudeDelta: 0.1,
                    longitudeDelta: 0.1,
                  }
                : DEFAULT_REGION
            }
            showsUserLocation
            showsMyLocationButton={false}
          >
            {facilities.map(facility => (
              <Marker
                key={facility.id}
                coordinate={{
                  latitude: facility.latitude,
                  longitude: facility.longitude,
                }}
                pinColor={kineticTokens.colors.primary}
              >
                <Callout
                  onPress={() =>
                    router.push({ pathname: '/facility/[id]', params: { id: facility.id } })
                  }
                >
                  <View style={styles.callout}>
                    <Typography variant="label">{facility.name}</Typography>
                    <Typography variant="caption">
                      {facility.activities[0]} • {facility.minCredits ?? '-'} CR
                    </Typography>
                    <Typography variant="caption" color={kineticTokens.colors.primary}>
                      Voir →
                    </Typography>
                  </View>
                </Callout>
              </Marker>
            ))}
          </MapView>

          {/* Bouton centrer sur ma position */}
          {userLocation && (
            <TouchableOpacity style={styles.locateBtn} onPress={centerOnUser}>
              <Typography variant="label" color={kineticTokens.colors['on-primary']}>
                ◎
              </Typography>
            </TouchableOpacity>
          )}

          {isLoading && (
            <View style={styles.mapLoader}>
              <ActivityIndicator color={kineticTokens.colors.primary} />
            </View>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: kineticTokens.colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingHorizontal: kineticTokens.spacing.sm,
    paddingVertical: kineticTokens.spacing.xs,
  },
  viewToggle: {
    flexDirection: 'row',
    backgroundColor: kineticTokens.colors['surface-container-low'],
    borderRadius: kineticTokens.radius.full,
    padding: 2,
  },
  toggleBtn: {
    paddingVertical: kineticTokens.spacing.xs,
    paddingHorizontal: kineticTokens.spacing.md,
    borderRadius: kineticTokens.radius.full,
  },
  toggleBtnActive: {
    backgroundColor: kineticTokens.colors.primary,
  },
  filtersContainer: {
    gap: kineticTokens.spacing.sm,
    paddingBottom: kineticTokens.spacing.sm,
  },
  filters: {
    flexGrow: 0,
    paddingHorizontal: kineticTokens.spacing.lg,
  },
  filterChip: {
    paddingVertical: kineticTokens.spacing.sm,
    paddingHorizontal: kineticTokens.spacing.md,
    borderRadius: kineticTokens.radius.full,
    backgroundColor: kineticTokens.colors['surface-container-low'],
    marginRight: kineticTokens.spacing.sm,
  },
  filterChipActive: {
    backgroundColor: kineticTokens.colors.primary,
  },
  input: {
    backgroundColor: kineticTokens.colors['surface-container-low'],
    color: kineticTokens.colors['on-surface'],
    borderRadius: kineticTokens.radius.md,
    padding: kineticTokens.spacing.md,
    borderWidth: 1,
    borderColor: kineticTokens.colors['surface-container-high'],
    fontFamily: kineticTokens.typography.body.fontFamily,
    fontSize: kineticTokens.typography.body.fontSize,
    marginHorizontal: kineticTokens.spacing.lg,
  },
  listContent: {
    paddingHorizontal: kineticTokens.spacing.lg,
    gap: kineticTokens.spacing.md,
    paddingBottom: kineticTokens.spacing.xl * 2,
  },
  loader: {
    marginTop: kineticTokens.spacing.xl,
  },
  facilityCard: {
    gap: kineticTokens.spacing.sm,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  mapContainer: {
    flex: 1,
  },
  map: {
    flex: 1,
  },
  callout: {
    padding: kineticTokens.spacing.sm,
    gap: kineticTokens.spacing.xs,
    minWidth: 160,
  },
  locateBtn: {
    position: 'absolute',
    bottom: kineticTokens.spacing.xl,
    right: kineticTokens.spacing.lg,
    width: 48,
    height: 48,
    borderRadius: kineticTokens.radius.full,
    backgroundColor: kineticTokens.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  mapLoader: {
    position: 'absolute',
    top: kineticTokens.spacing.md,
    alignSelf: 'center',
    backgroundColor: kineticTokens.colors['surface-container'],
    padding: kineticTokens.spacing.sm,
    borderRadius: kineticTokens.radius.full,
  },
});
