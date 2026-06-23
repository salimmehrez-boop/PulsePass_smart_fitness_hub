import { useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Typography, kineticTokens } from '@pulsepass/ui';
import { MaterialIcons } from '@expo/vector-icons';
import { api } from '../../lib/api';

type TournamentSport =
  | 'PADEL'
  | 'TENNIS'
  | 'BADMINTON'
  | 'SQUASH'
  | 'TABLE_TENNIS'
  | 'FOOTBALL'
  | 'BASKETBALL'
  | 'VOLLEYBALL';

type TournamentFormat = 'ROUND_ROBIN' | 'SINGLE_ELIMINATION' | 'GROUPS_THEN_FINAL';

const SPORT_OPTIONS: Array<{ value: TournamentSport; label: string }> = [
  { value: 'PADEL', label: 'Padel' },
  { value: 'TENNIS', label: 'Tennis' },
  { value: 'BADMINTON', label: 'Badminton' },
  { value: 'SQUASH', label: 'Squash' },
  { value: 'TABLE_TENNIS', label: 'Tennis de table' },
  { value: 'FOOTBALL', label: 'Football' },
  { value: 'BASKETBALL', label: 'Basketball' },
  { value: 'VOLLEYBALL', label: 'Volleyball' },
];

const FORMAT_OPTIONS: Array<{ value: TournamentFormat; label: string }> = [
  { value: 'ROUND_ROBIN', label: 'Round Robin' },
  { value: 'SINGLE_ELIMINATION', label: 'Élimination directe' },
  { value: 'GROUPS_THEN_FINAL', label: 'Groupes + Finale' },
];

function PickerModal<T extends string>({
  visible,
  title,
  options,
  onSelect,
  onClose,
}: {
  visible: boolean;
  title: string;
  options: Array<{ value: T; label: string }>;
  onSelect: (value: T) => void;
  onClose: () => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={onClose}>
        <View style={styles.pickerSheet}>
          <Typography variant="title" style={styles.pickerTitle}>
            {title}
          </Typography>
          {options.map(opt => (
            <TouchableOpacity
              key={opt.value}
              style={styles.pickerOption}
              onPress={() => {
                onSelect(opt.value);
                onClose();
              }}
            >
              <Typography variant="body" style={styles.pickerOptionText}>
                {opt.label}
              </Typography>
            </TouchableOpacity>
          ))}
        </View>
      </TouchableOpacity>
    </Modal>
  );
}

export default function CreateTournamentScreen() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [sport, setSport] = useState<TournamentSport | null>(null);
  const [format, setFormat] = useState<TournamentFormat | null>(null);
  const [maxParticipants, setMaxParticipants] = useState('');
  const [registrationDeadline, setRegistrationDeadline] = useState('');
  const [startAt, setStartAt] = useState('');
  const [endAt, setEndAt] = useState('');
  const [address, setAddress] = useState('');
  const [price, setPrice] = useState('0');
  const [showSportPicker, setShowSportPicker] = useState(false);
  const [showFormatPicker, setShowFormatPicker] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sportLabel = sport ? SPORT_OPTIONS.find(o => o.value === sport)?.label : null;
  const formatLabel = format ? FORMAT_OPTIONS.find(o => o.value === format)?.label : null;

  async function handleSubmit() {
    if (!name.trim() || !sport || !format || !maxParticipants || !registrationDeadline || !startAt || !endAt) {
      setError('Veuillez remplir tous les champs obligatoires.');
      return;
    }
    const max = parseInt(maxParticipants, 10);
    if (isNaN(max) || max < 4 || max > 128) {
      setError('Le nombre de participants doit être entre 4 et 128.');
      return;
    }
    const priceVal = parseInt(price, 10) || 0;

    setSubmitting(true);
    setError(null);
    try {
      const result = (await api.post('/tournaments', {
        name: name.trim(),
        sport,
        format,
        maxParticipants: max,
        registrationDeadline: new Date(registrationDeadline).toISOString(),
        startAt: new Date(startAt).toISOString(),
        endAt: new Date(endAt).toISOString(),
        address: address.trim() || undefined,
        price: priceVal,
      })) as { id: string };
      router.replace(`/tournaments/${result.id}` as never);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur lors de la création');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <MaterialIcons name="close" size={24} color={kineticTokens.colors['on-surface']} />
        </TouchableOpacity>
        <Typography variant="headline" style={styles.headerTitle}>
          Créer un tournoi
        </Typography>
      </View>

      <ScrollView contentContainerStyle={styles.form}>
        {error && (
          <View style={styles.errorBox}>
            <Typography variant="body" style={styles.errorText}>
              {error}
            </Typography>
          </View>
        )}

        <Typography variant="label" style={styles.label}>
          NOM DU TOURNOI *
        </Typography>
        <TextInput
          style={styles.input}
          value={name}
          onChangeText={setName}
          placeholder="Ex: Tournoi de padel Lyon"
          placeholderTextColor={kineticTokens.colors['on-surface-variant']}
        />

        <Typography variant="label" style={styles.label}>
          SPORT *
        </Typography>
        <TouchableOpacity style={styles.picker} onPress={() => setShowSportPicker(true)}>
          <Typography
            variant="body"
            style={[styles.pickerValue, !sportLabel && styles.pickerPlaceholder]}
          >
            {sportLabel ?? 'Sélectionner un sport'}
          </Typography>
          <MaterialIcons name="expand-more" size={20} color={kineticTokens.colors['on-surface-variant']} />
        </TouchableOpacity>

        <Typography variant="label" style={styles.label}>
          FORMAT *
        </Typography>
        <TouchableOpacity style={styles.picker} onPress={() => setShowFormatPicker(true)}>
          <Typography
            variant="body"
            style={[styles.pickerValue, !formatLabel && styles.pickerPlaceholder]}
          >
            {formatLabel ?? 'Sélectionner un format'}
          </Typography>
          <MaterialIcons name="expand-more" size={20} color={kineticTokens.colors['on-surface-variant']} />
        </TouchableOpacity>

        <Typography variant="label" style={styles.label}>
          NOMBRE MAX. DE PARTICIPANTS (4-128) *
        </Typography>
        <TextInput
          style={styles.input}
          value={maxParticipants}
          onChangeText={setMaxParticipants}
          placeholder="8"
          placeholderTextColor={kineticTokens.colors['on-surface-variant']}
          keyboardType="number-pad"
        />

        <Typography variant="label" style={styles.label}>
          DATE LIMITE D'INSCRIPTION * (AAAA-MM-JJ)
        </Typography>
        <TextInput
          style={styles.input}
          value={registrationDeadline}
          onChangeText={setRegistrationDeadline}
          placeholder="2026-08-01"
          placeholderTextColor={kineticTokens.colors['on-surface-variant']}
        />

        <Typography variant="label" style={styles.label}>
          DATE DE DÉBUT * (AAAA-MM-JJ)
        </Typography>
        <TextInput
          style={styles.input}
          value={startAt}
          onChangeText={setStartAt}
          placeholder="2026-08-15"
          placeholderTextColor={kineticTokens.colors['on-surface-variant']}
        />

        <Typography variant="label" style={styles.label}>
          DATE DE FIN * (AAAA-MM-JJ)
        </Typography>
        <TextInput
          style={styles.input}
          value={endAt}
          onChangeText={setEndAt}
          placeholder="2026-08-16"
          placeholderTextColor={kineticTokens.colors['on-surface-variant']}
        />

        <Typography variant="label" style={styles.label}>
          ADRESSE (optionnel)
        </Typography>
        <TextInput
          style={styles.input}
          value={address}
          onChangeText={setAddress}
          placeholder="Lyon, France"
          placeholderTextColor={kineticTokens.colors['on-surface-variant']}
        />

        <Typography variant="label" style={styles.label}>
          FRAIS D'INSCRIPTION (centimes, 0 = gratuit)
        </Typography>
        <TextInput
          style={styles.input}
          value={price}
          onChangeText={setPrice}
          placeholder="0"
          placeholderTextColor={kineticTokens.colors['on-surface-variant']}
          keyboardType="number-pad"
        />

        <TouchableOpacity
          style={[styles.submitBtn, submitting && { opacity: 0.6 }]}
          onPress={handleSubmit}
          disabled={submitting}
        >
          {submitting ? (
            <ActivityIndicator color="#000" />
          ) : (
            <Typography variant="label" style={styles.submitText}>
              CRÉER LE TOURNOI
            </Typography>
          )}
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>

      <PickerModal
        visible={showSportPicker}
        title="Choisir un sport"
        options={SPORT_OPTIONS}
        onSelect={setSport}
        onClose={() => setShowSportPicker(false)}
      />
      <PickerModal
        visible={showFormatPicker}
        title="Choisir un format"
        options={FORMAT_OPTIONS}
        onSelect={setFormat}
        onClose={() => setShowFormatPicker(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F0F0F' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 56,
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 12,
  },
  backBtn: { padding: 4 },
  headerTitle: { color: kineticTokens.colors['on-surface'], fontSize: 22, fontWeight: '700' },
  form: { padding: 16, gap: 4 },
  label: {
    color: kineticTokens.colors['on-surface-variant'],
    fontSize: 11,
    letterSpacing: 0.8,
    marginTop: 16,
    marginBottom: 6,
  },
  input: {
    backgroundColor: '#1C1C1E',
    borderRadius: 10,
    padding: 14,
    color: kineticTokens.colors['on-surface'],
    fontSize: 15,
  },
  picker: {
    backgroundColor: '#1C1C1E',
    borderRadius: 10,
    padding: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  pickerValue: { color: kineticTokens.colors['on-surface'], fontSize: 15 },
  pickerPlaceholder: { color: kineticTokens.colors['on-surface-variant'] },
  errorBox: {
    backgroundColor: '#93000a33',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
  },
  errorText: { color: '#FF6B42' },
  submitBtn: {
    backgroundColor: kineticTokens.colors['primary-container'],
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 24,
  },
  submitText: { color: '#000', fontWeight: '700', fontSize: 14 },
  modalOverlay: { flex: 1, backgroundColor: '#00000088', justifyContent: 'flex-end' },
  pickerSheet: {
    backgroundColor: '#1C1C1E',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    padding: 20,
    paddingBottom: 40,
    gap: 4,
  },
  pickerTitle: {
    color: kineticTokens.colors['on-surface'],
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  pickerOption: { padding: 14, borderRadius: 8 },
  pickerOptionText: { color: kineticTokens.colors['on-surface'], fontSize: 15 },
});
