import { useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, Modal, TextInput } from 'react-native';
import { Card, Typography, Button, kineticTokens } from '@pulsepass/ui';
import {
  getPartnerSlots,
  getPartnerFacilities,
  createPartnerSlot,
  cancelPartnerSlot,
  type PartnerSlot,
  type PartnerFacility,
} from '../../lib/auth';
import { SelectableOption } from '../../components/SelectableOption';

const ACTIVITIES: { value: PartnerSlot['activityType']; label: string }[] = [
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

function formatSlotTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString('fr-FR', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function PartnerSlotsScreen() {
  const [slots, setSlots] = useState<PartnerSlot[]>([]);
  const [facilities, setFacilities] = useState<PartnerFacility[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalVisible, setModalVisible] = useState(false);

  const [facilityId, setFacilityId] = useState('');
  const [activity, setActivity] = useState<PartnerSlot['activityType']>('YOGA');
  const [startAt, setStartAt] = useState('');
  const [endAt, setEndAt] = useState('');
  const [capacity, setCapacity] = useState('');
  const [creditCost, setCreditCost] = useState('');

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const [slotsData, facilitiesData] = await Promise.all([
        getPartnerSlots(),
        getPartnerFacilities(),
      ]);
      setSlots(slotsData);
      setFacilities(facilitiesData);
      if (facilitiesData.length > 0 && !facilityId) {
        setFacilityId(facilitiesData[0].id);
      }
    } catch {
      setError('Impossible de charger les créneaux.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate() {
    if (!facilityId || !startAt || !endAt || !capacity || !creditCost) return;

    try {
      await createPartnerSlot({
        facilityId,
        activityType: activity,
        startAt: new Date(startAt).toISOString(),
        endAt: new Date(endAt).toISOString(),
        capacity: Number(capacity),
        creditCost: Number(creditCost),
      });
      setModalVisible(false);
      resetForm();
      await load();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erreur lors de la création.';
      setError(message);
    }
  }

  async function handleCancel(slotId: string) {
    try {
      await cancelPartnerSlot(slotId);
      await load();
    } catch {
      setError("Impossible d'annuler le créneau.");
    }
  }

  function resetForm() {
    setActivity('YOGA');
    setStartAt('');
    setEndAt('');
    setCapacity('');
    setCreditCost('');
  }

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Typography variant="headline">Créneaux</Typography>
          <TouchableOpacity style={styles.addButton} onPress={() => setModalVisible(true)}>
            <Typography variant="label" color={kineticTokens.colors['on-primary']}>
              + Nouveau
            </Typography>
          </TouchableOpacity>
        </View>

        {error && (
          <Typography variant="caption" color={kineticTokens.colors.error}>
            {error}
          </Typography>
        )}

        {loading && <Typography variant="caption">Chargement...</Typography>}

        {slots.map(slot => (
          <Card key={slot.id} style={styles.slotCard}>
            <View style={styles.row}>
              <Typography variant="title">{slot.activityType}</Typography>
              <Typography
                variant="label"
                color={
                  slot.status === 'CANCELLED'
                    ? kineticTokens.colors.error
                    : slot.status === 'FULL'
                      ? kineticTokens.colors.warning
                      : kineticTokens.colors.success
                }
              >
                {slot.status}
              </Typography>
            </View>
            <Typography variant="body">{slot.facilityName}</Typography>
            <Typography variant="caption" color={kineticTokens.colors['on-surface-variant']}>
              {formatSlotTime(slot.startAt)} - {formatSlotTime(slot.endAt)}
            </Typography>
            <Typography variant="caption">
              {slot.currentBookings}/{slot.capacity} places • {slot.creditCost} CR
            </Typography>
            {slot.status !== 'CANCELLED' && (
              <Button title="Annuler" variant="ghost" onPress={() => handleCancel(slot.id)} />
            )}
          </Card>
        ))}
      </ScrollView>

      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Typography variant="title">Nouveau créneau</Typography>

            <Typography variant="label">Salle</Typography>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.activities}>
              {facilities.map(f => (
                <SelectableOption
                  key={f.id}
                  label={f.name}
                  selected={facilityId === f.id}
                  onPress={() => setFacilityId(f.id)}
                />
              ))}
            </ScrollView>

            <Typography variant="label">Activité</Typography>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.activities}>
              {ACTIVITIES.map(item => (
                <SelectableOption
                  key={item.value}
                  label={item.label}
                  selected={activity === item.value}
                  onPress={() => setActivity(item.value)}
                />
              ))}
            </ScrollView>

            <TextInput
              style={styles.input}
              placeholder="Début (YYYY-MM-DDTHH:MM)"
              placeholderTextColor={kineticTokens.colors['on-surface-variant']}
              value={startAt}
              onChangeText={setStartAt}
            />
            <TextInput
              style={styles.input}
              placeholder="Fin (YYYY-MM-DDTHH:MM)"
              placeholderTextColor={kineticTokens.colors['on-surface-variant']}
              value={endAt}
              onChangeText={setEndAt}
            />
            <TextInput
              style={styles.input}
              placeholder="Capacité"
              placeholderTextColor={kineticTokens.colors['on-surface-variant']}
              keyboardType="number-pad"
              value={capacity}
              onChangeText={setCapacity}
            />
            <TextInput
              style={styles.input}
              placeholder="Coût en crédits"
              placeholderTextColor={kineticTokens.colors['on-surface-variant']}
              keyboardType="number-pad"
              value={creditCost}
              onChangeText={setCreditCost}
            />

            <View style={styles.modalActions}>
              <Button title="Créer" onPress={handleCreate} />
              <Button title="Annuler" variant="ghost" onPress={() => setModalVisible(false)} />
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  addButton: {
    backgroundColor: kineticTokens.colors.primary,
    paddingVertical: kineticTokens.spacing.sm,
    paddingHorizontal: kineticTokens.spacing.md,
    borderRadius: kineticTokens.radius.full,
  },
  slotCard: {
    gap: kineticTokens.spacing.sm,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
  activities: {
    flexGrow: 0,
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
