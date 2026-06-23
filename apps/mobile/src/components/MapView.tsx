import React, { forwardRef } from 'react';
import RNMapView, {
  Marker as RNMarker,
  Callout as RNCallout,
  Polyline as RNPolyline,
  type Region,
  type LatLng,
} from 'react-native-maps';

export type { Region, LatLng };
export type MapViewRef = RNMapView;

interface MapViewProps {
  style?: object;
  initialRegion?: Region;
  region?: Region;
  showsUserLocation?: boolean;
  showsMyLocationButton?: boolean;
  children?: React.ReactNode;
}

export const MapView = forwardRef<RNMapView, MapViewProps>((props, ref) => (
  <RNMapView ref={ref} {...props} />
));

export const Marker = RNMarker;
export const Callout = RNCallout;
export const Polyline = RNPolyline;
