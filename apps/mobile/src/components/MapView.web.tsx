import React, { forwardRef, useImperativeHandle } from 'react';
import { View, StyleSheet } from 'react-native';
import { Typography } from '@pulsepass/ui';

export type Region = {
  latitude: number;
  longitude: number;
  latitudeDelta: number;
  longitudeDelta: number;
};

export type MapViewRef = {
  animateToRegion: (_region: Region, _duration?: number) => void;
};

interface MapViewProps {
  style?: object;
  initialRegion?: Region;
  region?: Region;
  showsUserLocation?: boolean;
  showsMyLocationButton?: boolean;
  children?: React.ReactNode;
}

export const MapView = forwardRef<MapViewRef, MapViewProps>((props, ref) => {
  useImperativeHandle(ref, () => ({
    animateToRegion: () => {},
  }));

  return (
    <View style={[styles.map, props.style]}>
      <Typography variant="caption" style={styles.hint}>
        Carte non disponible sur le web
      </Typography>
      {props.children}
    </View>
  );
});

interface MarkerProps {
  coordinate: { latitude: number; longitude: number };
  pinColor?: string;
  children?: React.ReactNode;
}

export function Marker(props: MarkerProps) {
  return <View style={styles.marker}>{props.children}</View>;
}

interface CalloutProps {
  children?: React.ReactNode;
  onPress?: () => void;
}

export function Callout(props: CalloutProps) {
  return (
    <View onTouchEnd={props.onPress} style={styles.callout}>
      {props.children}
    </View>
  );
}

const styles = StyleSheet.create({
  map: {
    flex: 1,
    backgroundColor: '#102034',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hint: {
    textAlign: 'center',
    padding: 16,
  },
  marker: {
    position: 'absolute',
  },
  callout: {
    padding: 8,
  },
});
