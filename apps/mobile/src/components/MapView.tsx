import { forwardRef, Component, type ReactNode } from 'react';
import { Text, StyleSheet, TouchableOpacity, Linking } from 'react-native';
import RNMapView, {
  Marker as RNMarker,
  Callout as RNCallout,
  Polyline as RNPolyline,
  type Region,
  type LatLng,
} from 'react-native-maps';

export type { Region, LatLng };
export type MapViewRef = RNMapView;

const MAPS_KEY = process.env.EXPO_PUBLIC_GOOGLE_MAPS_KEY ?? '';
const HAS_MAPS_KEY = MAPS_KEY.length > 10 && !MAPS_KEY.includes('PLACEHOLDER');

interface MapViewProps {
  style?: object;
  initialRegion?: Region;
  region?: Region;
  showsUserLocation?: boolean;
  showsMyLocationButton?: boolean;
  children?: ReactNode;
}

class MapErrorBoundary extends Component<
  { children: ReactNode; style?: object; region?: Region },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return <MapPlaceholder style={this.props.style} region={this.props.region} />;
    }
    return this.props.children;
  }
}

function MapPlaceholder({ style, region }: { style?: object; region?: Region }) {
  const lat = region?.latitude;
  const lng = region?.longitude;

  const openInMaps = () => {
    if (lat && lng) {
      Linking.openURL(`https://maps.google.com/?q=${lat},${lng}`);
    }
  };

  return (
    <TouchableOpacity
      style={[styles.placeholder, style]}
      onPress={lat && lng ? openInMaps : undefined}
      activeOpacity={lat && lng ? 0.7 : 1}
    >
      <Text style={styles.icon}>📍</Text>
      <Text style={styles.text}>Voir sur Google Maps</Text>
      {lat && lng && (
        <Text style={styles.coords}>
          {lat.toFixed(4)}, {lng.toFixed(4)}
        </Text>
      )}
    </TouchableOpacity>
  );
}

export const MapView = forwardRef<RNMapView, MapViewProps>(({ style, initialRegion, region, ...props }, ref) => {
  const displayRegion = region ?? initialRegion;

  if (!HAS_MAPS_KEY) {
    return <MapPlaceholder style={style} region={displayRegion} />;
  }

  return (
    <MapErrorBoundary style={style} region={displayRegion}>
      <RNMapView
        ref={ref}
        style={style}
        initialRegion={initialRegion}
        region={region}
        {...props}
      />
    </MapErrorBoundary>
  );
});

export const Marker = RNMarker;
export const Callout = RNCallout;
export const Polyline = RNPolyline;

const styles = StyleSheet.create({
  placeholder: {
    backgroundColor: '#1c1c2e',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    gap: 4,
  },
  icon: {
    fontSize: 32,
  },
  text: {
    color: '#a78bfa',
    fontSize: 14,
    fontWeight: '600',
  },
  coords: {
    color: '#666',
    fontSize: 11,
    marginTop: 2,
  },
});
