import { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, KeyboardAvoidingView, Platform, ActivityIndicator, Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api } from '../../lib/api';

const BG = '#031427';
const SURFACE = '#0b1c30';
const SURFACE_HIGH = '#1b2b3f';
const LIME = '#c3f400';
const ON_PRIMARY = '#1a2400';
const ON_SURFACE = '#d3e4fe';
const ON_VARIANT = '#8a95a8';

const ACTIVITY_TYPES = [
  { value: 'FOOTBALL', label: 'Football', icon: '⚽' },
  { value: 'PADEL', label: 'Padel', icon: '🎾' },
  { value: 'HIKING', label: 'Randonnée', icon: '🥾' },
  { value: 'FISHING', label: 'Pêche', icon: '🎣' },
  { value: 'RUNNING', label: 'Running', icon: '🏃' },
  { value: 'CYCLING', label: 'Vélo', icon: '🚴' },
  { value: 'TENNIS', label: 'Tennis', icon: '🥎' },
  { value: 'SWIMMING', label: 'Natation', icon: '🏊' },
  { value: 'BASKETBALL', label: 'Basketball', icon: '🏀' },
  { value: 'VOLLEYBALL', label: 'Volleyball', icon: '🏐' },
  { value: 'YOGA', label: 'Yoga', icon: '🧘' },
  { value: 'BOXING', label: 'Boxe', icon: '🥊' },
  { value: 'CROSSFIT', label: 'CrossFit', icon: '💪' },
  { value: 'MUSCULATION', label: 'Muscu', icon: '🏋️' },
  { value: 'OTHER', label: 'Autre', icon: '🏅' },
];

type Step = 'type' | 'details' | 'location' | 'settings';
type Visibility = 'PRIVATE' | 'FRIENDS' | 'PUBLIC';

const STEPS: Step[] = ['type', 'details', 'location', 'settings'];
const STEP_LABELS = ['Type', 'Détails', 'Lieu', 'Options'];

function toISOLocal(dateStr: string, timeStr: string): string {
  const [y, mo, d] = dateStr.split('-').map(Number);
  const [h, mi] = timeStr.split(':').map(Number);
  const dt = new Date(y, mo - 1, d, h, mi);
  return dt.toISOString();
}

export default function CreateActivityScreen() {
  const router = useRouter();
  const [step, setStep] = useState<Step>('type');
  const [loading, setLoading] = useState(false);

  // Form state
  const [activityType, setActivityType] = useState('');
  const [customLabel, setCustomLabel] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [address, setAddress] = useState('');
  const [maxParticipants, setMaxParticipants] = useState('');
  const [visibility, setVisibility] = useState<Visibility>('FRIENDS');

  const currentStepIndex = STEPS.indexOf(step);

  function goNext() {
    if (step === 'type') {
      if (!activityType) { Alert.alert('Sélectionne un type d\'activité'); return; }
      if (activityType === 'OTHER' && !customLabel.trim()) { Alert.alert('Précise le type d\'activité'); return; }
      setStep('details');
    } else if (step === 'details') {
      if (!title.trim()) { Alert.alert('Ajoute un titre'); return; }
      if (!date || !time) { Alert.alert('Choisis une date et une heure'); return; }
      setStep('location');
    } else if (step === 'location') {
      setStep('settings');
    }
  }

  function goBack() {
    const idx = STEPS.indexOf(step);
    if (idx > 0) setStep(STEPS[idx - 1]);
    else router.back();
  }

  const handleCreate = useCallback(async () => {
    setLoading(true);
    try {
      const startAt = toISOLocal(date, time);
      const endAt = endTime ? toISOLocal(date, endTime) : undefined;
      const body: Record<string, unknown> = {
        activityType: activityType || undefined,
        title: title.trim(),
        description: description.trim() || undefined,
        startAt,
        endAt,
        address: address.trim() || undefined,
        maxParticipants: maxParticipants ? Number(maxParticipants) : undefined,
        visibility,
      };
      if (activityType === 'OTHER') body.customActivityLabel = customLabel.trim();

      const res = await api.post('/activities', body) as { id: string };
      router.replace(`/activities/${res.id}` as never);
    } catch (e: unknown) {
      Alert.alert('Erreur', e instanceof Error ? e.message : 'Impossible de créer l\'activité');
    } finally {
      setLoading(false);
    }
  }, [activityType, customLabel, title, description, date, time, endTime, address, maxParticipants, visibility, router]);

  return (
    <SafeAreaView style={styles.screen}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={goBack} style={styles.backBtn}>
          <MaterialIcons name="arrow-back" size={24} color={ON_SURFACE} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Nouvelle activité</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Progress */}
      <View style={styles.progress}>
        {STEPS.map((s, i) => (
          <View key={s} style={styles.progressItem}>
            <View style={[styles.progressDot, i <= currentStepIndex && styles.progressDotActive]}>
              {i < currentStepIndex ? (
                <MaterialIcons name="check" size={12} color={ON_PRIMARY} />
              ) : (
                <Text style={[styles.progressNum, i === currentStepIndex && styles.progressNumActive]}>{i + 1}</Text>
              )}
            </View>
            <Text style={[styles.progressLabel, i === currentStepIndex && styles.progressLabelActive]}>
              {STEP_LABELS[i]}
            </Text>
          </View>
        ))}
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

          {/* STEP 1: Type */}
          {step === 'type' && (
            <View style={styles.stepContent}>
              <Text style={styles.stepTitle}>Quel type d'activité ?</Text>
              <View style={styles.typeGrid}>
                {ACTIVITY_TYPES.map(t => (
                  <TouchableOpacity
                    key={t.value}
                    style={[styles.typeCard, activityType === t.value && styles.typeCardSelected]}
                    onPress={() => setActivityType(t.value)}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.typeIcon}>{t.icon}</Text>
                    <Text style={[styles.typeLabel, activityType === t.value && styles.typeLabelSelected]}>
                      {t.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              {activityType === 'OTHER' && (
                <TextInput
                  style={styles.input}
                  placeholder="Ex: Frisbee, Pétanque, Escalade..."
                  placeholderTextColor={ON_VARIANT}
                  value={customLabel}
                  onChangeText={setCustomLabel}
                />
              )}
            </View>
          )}

          {/* STEP 2: Details */}
          {step === 'details' && (
            <View style={styles.stepContent}>
              <Text style={styles.stepTitle}>Décris ton activité</Text>

              <View style={styles.field}>
                <Text style={styles.fieldLabel}>TITRE *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Ex: Match de foot dimanche matin"
                  placeholderTextColor={ON_VARIANT}
                  value={title}
                  onChangeText={setTitle}
                  maxLength={120}
                />
              </View>

              <View style={styles.field}>
                <Text style={styles.fieldLabel}>DESCRIPTION</Text>
                <TextInput
                  style={[styles.input, styles.inputMulti]}
                  placeholder="Niveau requis, équipement à apporter..."
                  placeholderTextColor={ON_VARIANT}
                  value={description}
                  onChangeText={setDescription}
                  multiline
                  numberOfLines={3}
                  maxLength={500}
                />
              </View>

              <View style={styles.row}>
                <View style={[styles.field, { flex: 1 }]}>
                  <Text style={styles.fieldLabel}>DATE *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="AAAA-MM-JJ"
                    placeholderTextColor={ON_VARIANT}
                    value={date}
                    onChangeText={setDate}
                    keyboardType="numeric"
                    maxLength={10}
                  />
                </View>
                <View style={[styles.field, { flex: 1 }]}>
                  <Text style={styles.fieldLabel}>HEURE *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="HH:MM"
                    placeholderTextColor={ON_VARIANT}
                    value={time}
                    onChangeText={setTime}
                    keyboardType="numeric"
                    maxLength={5}
                  />
                </View>
                <View style={[styles.field, { flex: 1 }]}>
                  <Text style={styles.fieldLabel}>FIN</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="HH:MM"
                    placeholderTextColor={ON_VARIANT}
                    value={endTime}
                    onChangeText={setEndTime}
                    keyboardType="numeric"
                    maxLength={5}
                  />
                </View>
              </View>
            </View>
          )}

          {/* STEP 3: Location */}
          {step === 'location' && (
            <View style={styles.stepContent}>
              <Text style={styles.stepTitle}>Où ça se passe ?</Text>
              <View style={styles.field}>
                <Text style={styles.fieldLabel}>ADRESSE OU LIEU</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Ex: Stade Municipal, Casablanca"
                  placeholderTextColor={ON_VARIANT}
                  value={address}
                  onChangeText={setAddress}
                  maxLength={300}
                />
              </View>
              <Text style={styles.hint}>Le lieu est optionnel — tu pourras le partager dans le chat de groupe.</Text>
            </View>
          )}

          {/* STEP 4: Settings */}
          {step === 'settings' && (
            <View style={styles.stepContent}>
              <Text style={styles.stepTitle}>Derniers réglages</Text>

              <View style={styles.field}>
                <Text style={styles.fieldLabel}>NOMBRE DE PARTICIPANTS MAX</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Ex: 10 (laisser vide = illimité)"
                  placeholderTextColor={ON_VARIANT}
                  value={maxParticipants}
                  onChangeText={setMaxParticipants}
                  keyboardType="numeric"
                  maxLength={4}
                />
              </View>

              <View style={styles.field}>
                <Text style={styles.fieldLabel}>VISIBILITÉ</Text>
                <View style={styles.visOptions}>
                  {([
                    { value: 'PRIVATE', label: 'Privée', desc: 'Sur invitation uniquement', icon: 'lock' },
                    { value: 'FRIENDS', label: 'Buddies', desc: 'Visible de mes buddies', icon: 'people' },
                    { value: 'PUBLIC', label: 'Publique', desc: 'Visible de tous', icon: 'public' },
                  ] as const).map(opt => (
                    <TouchableOpacity
                      key={opt.value}
                      style={[styles.visOption, visibility === opt.value && styles.visOptionActive]}
                      onPress={() => setVisibility(opt.value)}
                      activeOpacity={0.8}
                    >
                      <MaterialIcons name={opt.icon} size={20} color={visibility === opt.value ? LIME : ON_VARIANT} />
                      <View>
                        <Text style={[styles.visLabel, visibility === opt.value && styles.visLabelActive]}>{opt.label}</Text>
                        <Text style={styles.visDesc}>{opt.desc}</Text>
                      </View>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Summary */}
              <View style={styles.summaryCard}>
                <Text style={styles.summaryTitle}>Récapitulatif</Text>
                <Text style={styles.summaryRow}>
                  {activityType === 'OTHER' ? customLabel : ACTIVITY_TYPES.find(t => t.value === activityType)?.label}
                  {' · '}{title}
                </Text>
                <Text style={styles.summaryRow}>{date} à {time}</Text>
                {address ? <Text style={styles.summaryRow}>📍 {address}</Text> : null}
                <Text style={styles.summaryRow}>
                  {visibility === 'PRIVATE' ? '🔒 Privée' : visibility === 'FRIENDS' ? '👥 Buddies' : '🌍 Publique'}
                  {maxParticipants ? ` · ${maxParticipants} max` : ''}
                </Text>
              </View>
            </View>
          )}
        </ScrollView>

        {/* Footer buttons */}
        <View style={styles.footer}>
          {step !== 'settings' ? (
            <TouchableOpacity style={styles.nextBtn} onPress={goNext} activeOpacity={0.85}>
              <Text style={styles.nextBtnText}>Suivant</Text>
              <MaterialIcons name="arrow-forward" size={18} color={ON_PRIMARY} />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity style={styles.nextBtn} onPress={handleCreate} disabled={loading} activeOpacity={0.85}>
              {loading ? (
                <ActivityIndicator color={ON_PRIMARY} />
              ) : (
                <>
                  <MaterialIcons name="check" size={18} color={ON_PRIMARY} />
                  <Text style={styles.nextBtnText}>Créer l'activité</Text>
                </>
              )}
            </TouchableOpacity>
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: BG },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, gap: 12 },
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { flex: 1, fontFamily: 'Montserrat', fontSize: 18, fontWeight: '700', color: ON_SURFACE, textAlign: 'center' },
  progress: { flexDirection: 'row', paddingHorizontal: 20, paddingBottom: 16, gap: 4 },
  progressItem: { flex: 1, alignItems: 'center', gap: 4 },
  progressDot: {
    width: 24, height: 24, borderRadius: 12,
    backgroundColor: SURFACE_HIGH, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: SURFACE_HIGH,
  },
  progressDotActive: { backgroundColor: LIME, borderColor: LIME },
  progressNum: { fontFamily: 'JetBrains Mono', fontSize: 10, fontWeight: '700', color: ON_VARIANT },
  progressNumActive: { color: ON_PRIMARY },
  progressLabel: { fontFamily: 'Inter', fontSize: 10, color: ON_VARIANT },
  progressLabelActive: { color: LIME, fontWeight: '600' },
  scroll: { flex: 1 },
  content: { padding: 20, paddingBottom: 20 },
  stepContent: { gap: 20 },
  stepTitle: { fontFamily: 'Montserrat', fontSize: 22, fontWeight: '700', color: ON_SURFACE },
  typeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  typeCard: {
    width: '30%', aspectRatio: 1, backgroundColor: SURFACE,
    borderRadius: 14, alignItems: 'center', justifyContent: 'center',
    gap: 6, borderWidth: 1, borderColor: SURFACE_HIGH,
  },
  typeCardSelected: { borderColor: LIME, backgroundColor: '#1a2400' },
  typeIcon: { fontSize: 28 },
  typeLabel: { fontFamily: 'Inter', fontSize: 11, fontWeight: '600', color: ON_VARIANT, textAlign: 'center' },
  typeLabelSelected: { color: LIME },
  field: { gap: 8 },
  fieldLabel: { fontFamily: 'JetBrains Mono', fontSize: 10, fontWeight: '600', color: LIME, letterSpacing: 1 },
  input: {
    backgroundColor: SURFACE, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 13,
    fontFamily: 'Inter', fontSize: 14, color: ON_SURFACE,
    borderWidth: 1, borderColor: SURFACE_HIGH,
  },
  inputMulti: { minHeight: 80, textAlignVertical: 'top', paddingTop: 13 },
  row: { flexDirection: 'row', gap: 8 },
  hint: { fontFamily: 'Inter', fontSize: 13, color: ON_VARIANT, lineHeight: 20 },
  visOptions: { gap: 10 },
  visOption: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    backgroundColor: SURFACE, borderRadius: 12, padding: 14,
    borderWidth: 1, borderColor: SURFACE_HIGH,
  },
  visOptionActive: { borderColor: LIME, backgroundColor: '#1a2400' },
  visLabel: { fontFamily: 'Montserrat', fontSize: 14, fontWeight: '700', color: ON_SURFACE },
  visLabelActive: { color: LIME },
  visDesc: { fontFamily: 'Inter', fontSize: 12, color: ON_VARIANT },
  summaryCard: { backgroundColor: SURFACE, borderRadius: 14, padding: 16, gap: 8, borderWidth: 1, borderColor: SURFACE_HIGH },
  summaryTitle: { fontFamily: 'Montserrat', fontSize: 14, fontWeight: '700', color: LIME, marginBottom: 4 },
  summaryRow: { fontFamily: 'Inter', fontSize: 14, color: ON_SURFACE },
  footer: { padding: 20, paddingBottom: 32 },
  nextBtn: {
    backgroundColor: LIME, borderRadius: 14, paddingVertical: 16,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
  },
  nextBtnText: { fontFamily: 'Montserrat', fontSize: 16, fontWeight: '700', color: ON_PRIMARY },
});
