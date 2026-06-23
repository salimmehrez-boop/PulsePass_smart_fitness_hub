import { useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView, TextInput, TouchableOpacity, Modal } from 'react-native';
import { Card, Typography, Button, kineticTokens } from '@pulsepass/ui';
import { getPartnerFacilities, updatePartnerFacility, type PartnerFacility } from '../../lib/auth';

export default function PartnerFacilitiesScreen() {
  const [facilities, setFacilities] = useState<PartnerFacility[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<PartnerFacility | null>(null);

  const [description, setDescription] = useState('');
  const [address, setAddress] = useState('');
  const [amenities, setAmenities] = useState('');
  const [geofencingRadius, setGeofencingRadius] = useState('');

  async function load() {
    setLoading(true);
    try {
      const data = await getPartnerFacilities();
      setFacilities(data);
    } catch {
      setError('Impossible de charger les salles.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function openEdit(facility: PartnerFacility) {
    setSelected(facility);
    setDescription(facility.description ?? '');
    setAddress(facility.address);
    setAmenities(facility.amenities.join(', '));
    setGeofencingRadius(String(facility.geofencingRadius));
  }

  async function handleSave() {
    if (!selected) return;

    try {
      await updatePartnerFacility(selected.id, {
        description,
        address,
        amenities: amenities
          .split(',')
          .map(a => a.trim())
          .filter(Boolean),
        geofencingRadius: Number(geofencingRadius),
      });
      setSelected(null);
      await load();
    } catch {
      setError('Impossible de mettre à jour la salle.');
    }
  }

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Typography variant="headline">Paramètres des salles</Typography>

        {error && (
          <Typography variant="caption" color={kineticTokens.colors.error}>
            {error}
          </Typography>
        )}

        {loading && <Typography variant="caption">Chargement...</Typography>}

        {facilities.map(facility => (
          <TouchableOpacity key={facility.id} onPress={() => openEdit(facility)}>
            <Card style={styles.facilityCard}>
              <Typography variant="title">{facility.name}</Typography>
              <Typography variant="body" color={kineticTokens.colors['on-surface-variant']}>
                {facility.address}
              </Typography>
              <Typography variant="caption">
                Équipements : {facility.amenities.join(' • ') || 'Aucun'}
              </Typography>
              <Typography variant="caption" color={kineticTokens.colors.primary}>
                Rayon geofencing : {facility.geofencingRadius}m
              </Typography>
            </Card>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <Modal visible={!!selected} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Typography variant="title">{selected?.name}</Typography>

            <TextInput
              style={styles.input}
              placeholder="Description"
              placeholderTextColor={kineticTokens.colors['on-surface-variant']}
              value={description}
              onChangeText={setDescription}
              multiline
            />
            <TextInput
              style={styles.input}
              placeholder="Adresse"
              placeholderTextColor={kineticTokens.colors['on-surface-variant']}
              value={address}
              onChangeText={setAddress}
            />
            <TextInput
              style={styles.input}
              placeholder="Équipements (séparés par des virgules)"
              placeholderTextColor={kineticTokens.colors['on-surface-variant']}
              value={amenities}
              onChangeText={setAmenities}
            />
            <TextInput
              style={styles.input}
              placeholder="Rayon geofencing (m)"
              placeholderTextColor={kineticTokens.colors['on-surface-variant']}
              keyboardType="number-pad"
              value={geofencingRadius}
              onChangeText={setGeofencingRadius}
            />

            <View style={styles.modalActions}>
              <Button title="Enregistrer" onPress={handleSave} />
              <Button title="Annuler" variant="ghost" onPress={() => setSelected(null)} />
            </View>
          </View>
        </View>
      </Modal>
    </View>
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
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    padding: kineticTokens.spacing.lg,
  },
  modalContent: {
    backgroundColor: kineticTokens.colors['surface-container'],
    borderRadius: kineticTokens.radius.lg,
    padding: kineticTokens.spacing.lg,
    gap: kineticTokens.spacing.md,
    maxHeight: '90%',
  },
  input: {
    backgroundColor: kineticTokens.colors['surface-container-low'],
    color: kineticTokens.colors['on-surface'],
    borderRadius: kineticTokens.radius.md,
    padding: kineticTokens.spacing.md,
    fontFamily: kineticTokens.typography.body.fontFamily,
    fontSize: kineticTokens.typography.body.fontSize,
  },
  modalActions: {
    gap: kineticTokens.spacing.sm,
    marginTop: kineticTokens.spacing.md,
  },
});
