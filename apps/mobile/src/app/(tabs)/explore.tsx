import { View, StyleSheet, ScrollView } from 'react-native';
import { Card, Typography, kineticTokens } from '@pulsepass/ui';

const FACILITIES = [
  { id: '1', name: 'Studio Zen', activity: 'Yoga', distance: '1.2 km', credits: 3 },
  { id: '2', name: 'Padel Club', activity: 'Padel', distance: '2.5 km', credits: 5 },
  { id: '3', name: 'CrossFit Box', activity: 'CrossFit', distance: '3.0 km', credits: 4 },
];

export default function ExploreScreen() {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Typography variant="headline">Explorer</Typography>
      <Typography variant="caption">Salles partenaires près de toi</Typography>

      {FACILITIES.map(facility => (
        <Card key={facility.id} style={styles.facilityCard}>
          <View style={styles.row}>
            <Typography variant="title">{facility.name}</Typography>
            <Typography variant="label" color={kineticTokens.colors.primary}>
              {facility.credits} CR
            </Typography>
          </View>
          <Typography variant="body">
            {facility.activity} • {facility.distance}
          </Typography>
        </Card>
      ))}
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
  facilityCard: {
    gap: kineticTokens.spacing.sm,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});
