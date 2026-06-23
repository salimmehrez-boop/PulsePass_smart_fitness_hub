import { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  TextInput,
  Platform,
  Alert,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Typography, kineticTokens } from '@pulsepass/ui';
import { MaterialIcons } from '@expo/vector-icons';
import { WebView } from 'react-native-webview';
import { api } from '../../../lib/api';
import { useAuthStore } from '../../../stores/auth';
import type { EventDetail } from './types';

// ─── Types ───────────────────────────────────────────────────────────────────

interface CustomField {
  key: string;
  label: string;
  type: 'text' | 'number' | 'boolean';
  required?: boolean;
}

interface RegistrationResult {
  registration: {
    id: string;
    status: 'PENDING_DOCUMENTS' | 'PENDING_PAYMENT' | 'CONFIRMED' | 'WAITLISTED' | 'CANCELLED';
    eventId: string;
  };
  paymentUrl: string | null;
}

const STEPS = ['Récapitulatif', 'Formulaire', 'Documents', 'Paiement'] as const;
type Step = 0 | 1 | 2 | 3;

// ─── ProgressBar ─────────────────────────────────────────────────────────────

function ProgressBar({ current, total }: { current: number; total: number }) {
  return (
    <View style={progStyles.container}>
      {Array.from({ length: total }).map((_, i) => (
        <View
          key={i}
          style={[
            progStyles.segment,
            i < current ? progStyles.done : i === current ? progStyles.active : progStyles.pending,
          ]}
        />
      ))}
    </View>
  );
}

const progStyles = StyleSheet.create({
  container: { flexDirection: 'row', gap: 4, paddingHorizontal: 20, paddingTop: 12 },
  segment: { flex: 1, height: 3, borderRadius: 2 },
  done: { backgroundColor: kineticTokens.colors['primary-container'] },
  active: { backgroundColor: kineticTokens.colors['primary-container'], opacity: 0.6 },
  pending: { backgroundColor: kineticTokens.colors['surface-container-high'] },
});

// ─── Step 0 — Récapitulatif ──────────────────────────────────────────────────

function StepSummary({ event, onNext }: { event: EventDetail; onNext: () => void }) {
  const isFull = event.placesLeft === 0;

  return (
    <ScrollView contentContainerStyle={stepStyles.content}>
      <View style={stepStyles.eventCard}>
        <View style={stepStyles.eventHeader}>
          <Typography variant="title" style={stepStyles.eventTitle}>
            {event.title}
          </Typography>
          {isFull && (
            <View style={stepStyles.waitlistPill}>
              <Typography variant="label" style={stepStyles.waitlistText}>
                LISTE D'ATTENTE
              </Typography>
            </View>
          )}
        </View>

        <InfoRow
          icon="calendar-today"
          text={new Date(event.startAt).toLocaleDateString('fr-FR', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          })}
        />
        <InfoRow icon="location-on" text={event.address} />

        <View style={stepStyles.divider} />

        <View style={stepStyles.priceRow}>
          <Typography variant="body" style={stepStyles.priceLabel}>
            Frais d'inscription
          </Typography>
          <Typography
            variant="title"
            style={event.price === 0 ? stepStyles.priceValueFree : stepStyles.priceValue}
          >
            {event.price === 0 ? 'GRATUIT' : `${(event.price / 100).toFixed(2)} €`}
          </Typography>
        </View>

        {event.requiresMedical && (
          <View style={stepStyles.alertBox}>
            <MaterialIcons name="medical-services" size={16} color="#FF6B42" />
            <Typography variant="label" style={stepStyles.alertText}>
              Certificat médical de moins de 3 mois requis
            </Typography>
          </View>
        )}
      </View>

      <View style={stepStyles.termsBox}>
        <MaterialIcons
          name="info-outline"
          size={14}
          color={kineticTokens.colors['on-surface-variant']}
        />
        <Typography variant="body" style={stepStyles.termsText}>
          En vous inscrivant, vous acceptez le règlement de l'événement et les conditions générales
          de PulsePass.
        </Typography>
      </View>

      <TouchableOpacity style={stepStyles.nextBtn} onPress={onNext}>
        <Typography variant="label" style={stepStyles.nextBtnText}>
          {isFull ? "REJOINDRE LA LISTE D'ATTENTE" : 'CONTINUER'}
        </Typography>
        <MaterialIcons name="arrow-forward" size={16} color="#000" />
      </TouchableOpacity>
    </ScrollView>
  );
}

function InfoRow({ icon, text }: { icon: string; text: string }) {
  return (
    <View style={stepStyles.infoRow}>
      <MaterialIcons
        name={icon as never}
        size={16}
        color={kineticTokens.colors['primary-container']}
      />
      <Typography variant="body" style={stepStyles.infoText}>
        {text}
      </Typography>
    </View>
  );
}

// ─── Step 1 — Formulaire ─────────────────────────────────────────────────────

function StepForm({
  fields,
  answers,
  onChange,
  onNext,
  onBack,
}: {
  fields: CustomField[];
  answers: Record<string, string>;
  onChange: (key: string, value: string) => void;
  onNext: () => void;
  onBack: () => void;
}) {
  const canContinue = fields.every(f => !f.required || (answers[f.key] ?? '').trim().length > 0);

  if (fields.length === 0) {
    onNext();
    return null;
  }

  return (
    <ScrollView contentContainerStyle={stepStyles.content}>
      <Typography variant="title" style={stepStyles.stepTitle}>
        Informations complémentaires
      </Typography>
      <Typography variant="body" style={stepStyles.stepSubtitle}>
        L'organisateur a besoin de ces informations pour votre inscription.
      </Typography>

      {fields.map(field => (
        <View key={field.key} style={stepStyles.fieldGroup}>
          <Typography variant="label" style={stepStyles.fieldLabel}>
            {field.label.toUpperCase()}
            {field.required ? ' *' : ''}
          </Typography>
          <TextInput
            style={stepStyles.input}
            value={answers[field.key] ?? ''}
            onChangeText={v => onChange(field.key, v)}
            keyboardType={field.type === 'number' ? 'numeric' : 'default'}
            placeholderTextColor={kineticTokens.colors['on-surface-variant']}
            placeholder={`Votre ${field.label.toLowerCase()}`}
          />
        </View>
      ))}

      <View style={stepStyles.navRow}>
        <TouchableOpacity style={stepStyles.backBtn} onPress={onBack}>
          <MaterialIcons name="arrow-back" size={16} color={kineticTokens.colors['on-surface']} />
          <Typography variant="label" style={stepStyles.backBtnText}>
            RETOUR
          </Typography>
        </TouchableOpacity>
        <TouchableOpacity
          style={[stepStyles.nextBtn, !canContinue && stepStyles.nextBtnDisabled]}
          onPress={onNext}
          disabled={!canContinue}
        >
          <Typography variant="label" style={stepStyles.nextBtnText}>
            CONTINUER
          </Typography>
          <MaterialIcons name="arrow-forward" size={16} color="#000" />
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

// ─── Step 2 — Documents ──────────────────────────────────────────────────────

function StepDocuments({
  requiresMedical,
  confirmed,
  onConfirm,
  onNext,
  onBack,
}: {
  requiresMedical: boolean;
  confirmed: boolean;
  onConfirm: (v: boolean) => void;
  onNext: () => void;
  onBack: () => void;
}) {
  if (!requiresMedical) {
    onNext();
    return null;
  }

  return (
    <ScrollView contentContainerStyle={stepStyles.content}>
      <Typography variant="title" style={stepStyles.stepTitle}>
        Certificat médical
      </Typography>
      <Typography variant="body" style={stepStyles.stepSubtitle}>
        Cet événement requiert un certificat médical de non contre-indication à la pratique sportive
        de compétition, daté de moins de 3 mois.
      </Typography>

      <View style={stepStyles.docCard}>
        <MaterialIcons
          name="description"
          size={40}
          color={kineticTokens.colors['primary-container']}
        />
        <Typography variant="body" style={stepStyles.docText}>
          Apportez votre certificat médical original le jour de l'événement lors du retrait de votre
          dossard.
        </Typography>
        <Typography variant="label" style={stepStyles.docSub}>
          L'upload numérique sera disponible dans une prochaine version.
        </Typography>
      </View>

      <TouchableOpacity style={stepStyles.checkRow} onPress={() => onConfirm(!confirmed)}>
        <View style={[stepStyles.checkbox, confirmed && stepStyles.checkboxChecked]}>
          {confirmed && <MaterialIcons name="check" size={14} color="#000" />}
        </View>
        <Typography variant="body" style={stepStyles.checkText}>
          Je confirme disposer d'un certificat médical valide
        </Typography>
      </TouchableOpacity>

      <View style={stepStyles.navRow}>
        <TouchableOpacity style={stepStyles.backBtn} onPress={onBack}>
          <MaterialIcons name="arrow-back" size={16} color={kineticTokens.colors['on-surface']} />
          <Typography variant="label" style={stepStyles.backBtnText}>
            RETOUR
          </Typography>
        </TouchableOpacity>
        <TouchableOpacity
          style={[stepStyles.nextBtn, !confirmed && stepStyles.nextBtnDisabled]}
          onPress={onNext}
          disabled={!confirmed}
        >
          <Typography variant="label" style={stepStyles.nextBtnText}>
            CONTINUER
          </Typography>
          <MaterialIcons name="arrow-forward" size={16} color="#000" />
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

// ─── Step 3 — Paiement / Confirmation ────────────────────────────────────────

function StepPayment({
  event,
  formAnswers,
  onBack,
  onSuccess,
}: {
  event: EventDetail;
  formAnswers: Record<string, string>;
  onBack: () => void;
  onSuccess: (result: RegistrationResult) => void;
}) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [paymentUrl, setPaymentUrl] = useState<string | null>(null);
  const [pendingResult, setPendingResult] = useState<RegistrationResult | null>(null);

  const handleSubmit = useCallback(async () => {
    setSubmitting(true);
    setError(null);
    try {
      const result = (await api.post(`/events/${event.id}/register`, {
        formAnswers,
      })) as RegistrationResult;

      if (result.registration.status === 'PENDING_PAYMENT' && result.paymentUrl) {
        setPendingResult(result);
        setPaymentUrl(result.paymentUrl);
        setSubmitting(false);
        return;
      }

      onSuccess(result);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Une erreur est survenue.';
      setError(msg);
      setSubmitting(false);
    }
  }, [event.id, formAnswers, onSuccess]);

  const isFree = event.price === 0;

  // CMI WebView payment flow
  if (paymentUrl && pendingResult) {
    return (
      <View style={{ flex: 1 }}>
        <View style={stepStyles.webviewHeader}>
          <TouchableOpacity
            onPress={() => {
              setPaymentUrl(null);
              setPendingResult(null);
              setError('Paiement annulé.');
            }}
          >
            <MaterialIcons name="close" size={22} color={kineticTokens.colors['on-surface']} />
          </TouchableOpacity>
          <Typography variant="label" style={stepStyles.webviewTitle}>
            PAIEMENT SÉCURISÉ CMI
          </Typography>
          <View style={{ width: 22 }} />
        </View>
        <WebView
          source={{ uri: paymentUrl }}
          onNavigationStateChange={navState => {
            if (navState.url.includes('/cmi/ok')) {
              onSuccess(pendingResult);
            } else if (navState.url.includes('/cmi/fail')) {
              setError('Paiement refusé. Veuillez réessayer.');
              setPaymentUrl(null);
              setPendingResult(null);
            }
          }}
        />
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={stepStyles.content}>
      <Typography variant="title" style={stepStyles.stepTitle}>
        {isFree ? 'Confirmation' : 'Paiement'}
      </Typography>

      <View style={stepStyles.summaryCard}>
        <View style={stepStyles.summaryRow}>
          <Typography variant="body" style={stepStyles.summaryLabel}>
            Événement
          </Typography>
          <Typography variant="label" style={stepStyles.summaryValue} numberOfLines={1}>
            {event.title}
          </Typography>
        </View>
        <View style={stepStyles.summaryRow}>
          <Typography variant="body" style={stepStyles.summaryLabel}>
            Frais
          </Typography>
          <Typography
            variant="label"
            style={[stepStyles.summaryValue, isFree && { color: '#297E2D' }]}
          >
            {isFree ? 'GRATUIT' : `${(event.price / 100).toFixed(2)} MAD`}
          </Typography>
        </View>
      </View>

      {!isFree && (
        <View style={stepStyles.cmiInfoBox}>
          <MaterialIcons name="lock" size={16} color={kineticTokens.colors['primary-container']} />
          <Typography variant="body" style={stepStyles.cmiInfoText}>
            Vous serez redirigé vers la plateforme de paiement sécurisé CMI (carte bancaire
            marocaine).
          </Typography>
        </View>
      )}

      {error && (
        <View style={stepStyles.errorBox}>
          <MaterialIcons name="error-outline" size={16} color={kineticTokens.colors.error} />
          <Typography variant="body" style={stepStyles.errorText}>
            {error}
          </Typography>
        </View>
      )}

      <View style={stepStyles.navRow}>
        <TouchableOpacity style={stepStyles.backBtn} onPress={onBack} disabled={submitting}>
          <MaterialIcons name="arrow-back" size={16} color={kineticTokens.colors['on-surface']} />
          <Typography variant="label" style={stepStyles.backBtnText}>
            RETOUR
          </Typography>
        </TouchableOpacity>
        <TouchableOpacity
          style={stepStyles.nextBtn}
          onPress={handleSubmit}
          disabled={submitting}
        >
          {submitting ? (
            <ActivityIndicator size="small" color="#000" />
          ) : (
            <>
              <Typography variant="label" style={stepStyles.nextBtnText}>
                {isFree ? 'CONFIRMER' : 'PAYER AVEC CMI'}
              </Typography>
              <MaterialIcons name="check" size={16} color="#000" />
            </>
          )}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

// ─── Success Screen ───────────────────────────────────────────────────────────

function SuccessScreen({
  result,
  eventId,
  onClose,
}: {
  result: RegistrationResult;
  eventId: string;
  onClose: () => void;
}) {
  const router = useRouter();
  const isWaitlisted = result.registration.status === 'WAITLISTED';
  const isPendingDocs = result.registration.status === 'PENDING_DOCUMENTS';
  const isConfirmed = result.registration.status === 'CONFIRMED';

  return (
    <View style={successStyles.container}>
      <View style={successStyles.iconWrap}>
        <MaterialIcons
          name={isWaitlisted ? 'hourglass-top' : 'check-circle'}
          size={64}
          color={isWaitlisted ? '#0072EE' : kineticTokens.colors['primary-container']}
        />
      </View>

      <Typography variant="headline" style={successStyles.title}>
        {isWaitlisted
          ? "Sur liste d'attente"
          : isPendingDocs
            ? 'Inscription en attente'
            : 'Inscription confirmée !'}
      </Typography>

      <Typography variant="body" style={successStyles.subtitle}>
        {isWaitlisted
          ? 'Vous serez notifié(e) si une place se libère.'
          : isPendingDocs
            ? 'Apportez votre certificat médical le jour J pour finaliser votre inscription.'
            : 'Votre place est réservée. Rendez-vous le jour J !'}
      </Typography>

      {isConfirmed && (
        <TouchableOpacity
          style={successStyles.passBtn}
          onPress={() => router.replace(`/events/${eventId}/pass` as never)}
        >
          <MaterialIcons name="qr-code" size={18} color="#000" />
          <Typography variant="label" style={successStyles.passBtnText}>
            VOIR MON PASS
          </Typography>
        </TouchableOpacity>
      )}

      <TouchableOpacity style={successStyles.btn} onPress={onClose}>
        <Typography variant="label" style={successStyles.btnText}>
          RETOUR À L'ÉVÉNEMENT
        </Typography>
      </TouchableOpacity>
    </View>
  );
}

const successStyles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    gap: 20,
    backgroundColor: kineticTokens.colors.background,
  },
  iconWrap: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: kineticTokens.colors['surface-container'],
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { color: kineticTokens.colors['on-surface'], textAlign: 'center', fontSize: 22 },
  subtitle: {
    color: kineticTokens.colors['on-surface-variant'],
    textAlign: 'center',
    lineHeight: 22,
  },
  passBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: kineticTokens.colors['primary-container'],
    paddingHorizontal: 28,
    paddingVertical: 16,
    borderRadius: 8,
    width: '100%',
    justifyContent: 'center',
  },
  passBtnText: { color: '#000', fontSize: 13, fontWeight: '800', letterSpacing: 0.8 },
  btn: {
    marginTop: 4,
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: kineticTokens.colors['surface-container-high'],
  },
  btnText: {
    color: kineticTokens.colors['on-surface-variant'],
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
});

// ─── Main Screen ─────────────────────────────────────────────────────────────

export default function RegisterScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();

  const [event, setEvent] = useState<EventDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [step, setStep] = useState<Step>(0);
  const [formAnswers, setFormAnswers] = useState<Record<string, string>>({});
  const [medicalConfirmed, setMedicalConfirmed] = useState(false);
  const [result, setResult] = useState<RegistrationResult | null>(null);

  useEffect(() => {
    if (!isAuthenticated) {
      router.replace('/login');
      return;
    }
    if (!id) return;
    (api.get(`/events/${id}`) as Promise<EventDetail>)
      .then(setEvent)
      .catch(() => Alert.alert('Erreur', "Impossible de charger l'événement."))
      .finally(() => setLoading(false));
  }, [id, isAuthenticated, router]);

  const customFields: CustomField[] = Array.isArray(
    (event as EventDetail & { customFormFields?: unknown })?.customFormFields
  )
    ? (((event as EventDetail & { customFormFields?: unknown[] })?.customFormFields ??
        []) as CustomField[])
    : [];

  const visibleSteps = STEPS.filter((_, i) => {
    if (i === 1 && customFields.length === 0) return false;
    if (i === 2 && !event?.requiresMedical) return false;
    return true;
  });
  const totalVisible = visibleSteps.length;

  function currentVisibleIndex() {
    return visibleSteps.indexOf(STEPS[step]);
  }

  const next = useCallback(() => {
    if (step === 0) {
      if (customFields.length > 0) {
        setStep(1);
        return;
      }
      if (event?.requiresMedical) {
        setStep(2);
        return;
      }
      setStep(3);
    } else if (step === 1) {
      if (event?.requiresMedical) {
        setStep(2);
        return;
      }
      setStep(3);
    } else if (step === 2) {
      setStep(3);
    }
  }, [step, customFields.length, event?.requiresMedical]);

  const back = useCallback(() => {
    if (step === 3) {
      if (event?.requiresMedical) {
        setStep(2);
        return;
      }
      if (customFields.length > 0) {
        setStep(1);
        return;
      }
      setStep(0);
    } else if (step === 2) {
      if (customFields.length > 0) {
        setStep(1);
        return;
      }
      setStep(0);
    } else if (step === 1) {
      setStep(0);
    } else {
      router.back();
    }
  }, [step, event?.requiresMedical, customFields.length, router]);

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={kineticTokens.colors['primary-container']} size="large" />
      </View>
    );
  }

  if (!event) {
    return (
      <View style={styles.centered}>
        <Typography variant="body" style={{ color: kineticTokens.colors['on-surface-variant'] }}>
          Événement introuvable.
        </Typography>
      </View>
    );
  }

  if (result) {
    return <SuccessScreen result={result} eventId={id ?? ''} onClose={() => router.back()} />;
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.headerBack}
          onPress={() => (step === 0 ? router.back() : back())}
        >
          <MaterialIcons name="close" size={22} color={kineticTokens.colors['on-surface']} />
        </TouchableOpacity>
        <Typography variant="label" style={styles.headerTitle}>
          {visibleSteps[currentVisibleIndex()] ?? 'Inscription'}
        </Typography>
        <Typography variant="body" style={styles.headerStep}>
          {currentVisibleIndex() + 1} / {totalVisible}
        </Typography>
      </View>

      <ProgressBar current={currentVisibleIndex()} total={totalVisible} />

      {step === 0 && <StepSummary event={event} onNext={next} />}
      {step === 1 && (
        <StepForm
          fields={customFields}
          answers={formAnswers}
          onChange={(k, v) => setFormAnswers(prev => ({ ...prev, [k]: v }))}
          onNext={next}
          onBack={back}
        />
      )}
      {step === 2 && (
        <StepDocuments
          requiresMedical={event.requiresMedical}
          confirmed={medicalConfirmed}
          onConfirm={setMedicalConfirmed}
          onNext={next}
          onBack={back}
        />
      )}
      {step === 3 && (
        <StepPayment event={event} formAnswers={formAnswers} onBack={back} onSuccess={setResult} />
      )}
    </View>
  );
}

// ─── Shared styles ────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: kineticTokens.colors.background },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: kineticTokens.colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'ios' ? 56 : 16,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: kineticTokens.colors['surface-container-high'],
  },
  headerBack: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  headerTitle: {
    color: kineticTokens.colors['on-surface'],
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 1,
  },
  headerStep: { color: kineticTokens.colors['on-surface-variant'], fontSize: 12 },
});

const stepStyles = StyleSheet.create({
  content: { padding: 20, gap: 16, paddingBottom: 40 },
  stepTitle: { color: kineticTokens.colors['on-surface'], fontSize: 18, fontWeight: '700' },
  stepSubtitle: { color: kineticTokens.colors['on-surface-variant'], fontSize: 14, lineHeight: 20 },

  eventCard: {
    backgroundColor: kineticTokens.colors['surface-container'],
    borderRadius: 8,
    borderWidth: 1,
    borderColor: kineticTokens.colors['surface-container-high'],
    padding: 16,
    gap: 10,
  },
  eventHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  eventTitle: {
    flex: 1,
    color: kineticTokens.colors['on-surface'],
    fontSize: 16,
    fontWeight: '700',
  },
  waitlistPill: {
    backgroundColor: '#0072EE',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 9999,
  },
  waitlistText: { color: '#fff', fontSize: 8, fontWeight: '800', letterSpacing: 0.5 },
  infoRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  infoText: { color: kineticTokens.colors['on-surface-variant'], fontSize: 13, flex: 1 },
  divider: { height: 1, backgroundColor: kineticTokens.colors['surface-container-high'] },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  priceLabel: { color: kineticTokens.colors['on-surface-variant'], fontSize: 14 },
  priceValue: { color: kineticTokens.colors['on-surface'], fontSize: 18, fontWeight: '700' },
  priceValueFree: { color: '#297E2D', fontSize: 18, fontWeight: '700' },
  alertBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: 'rgba(255,107,66,0.1)',
    borderRadius: 6,
    padding: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,107,66,0.3)',
  },
  alertText: { color: '#FF6B42', fontSize: 12, fontWeight: '700', flex: 1 },

  termsBox: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  termsText: {
    color: kineticTokens.colors['on-surface-variant'],
    fontSize: 12,
    flex: 1,
    lineHeight: 18,
  },

  navRow: { flexDirection: 'row', gap: 10, marginTop: 8 },
  backBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: kineticTokens.colors['surface-container'],
    borderRadius: 8,
    borderWidth: 1,
    borderColor: kineticTokens.colors['surface-container-high'],
    paddingVertical: 16,
  },
  backBtnText: {
    color: kineticTokens.colors['on-surface'],
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  nextBtn: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: kineticTokens.colors['primary-container'],
    borderRadius: 8,
    paddingVertical: 16,
  },
  nextBtnDisabled: { opacity: 0.4 },
  nextBtnText: { color: '#000', fontSize: 12, fontWeight: '800', letterSpacing: 0.5 },

  fieldGroup: { gap: 6 },
  fieldLabel: {
    color: kineticTokens.colors['on-surface-variant'],
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
  },
  input: {
    backgroundColor: kineticTokens.colors['surface-container'],
    borderRadius: 8,
    borderWidth: 1,
    borderColor: kineticTokens.colors['surface-container-high'],
    color: kineticTokens.colors['on-surface'],
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
  },

  docCard: {
    backgroundColor: kineticTokens.colors['surface-container'],
    borderRadius: 8,
    borderWidth: 1,
    borderColor: kineticTokens.colors['surface-container-high'],
    padding: 20,
    alignItems: 'center',
    gap: 12,
  },
  docText: {
    color: kineticTokens.colors['on-surface-variant'],
    textAlign: 'center',
    lineHeight: 22,
  },
  docSub: {
    color: kineticTokens.colors['on-surface-variant'],
    fontSize: 10,
    textAlign: 'center',
    letterSpacing: 0.5,
  },

  checkRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: kineticTokens.colors['surface-container-high'],
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  checkboxChecked: {
    backgroundColor: kineticTokens.colors['primary-container'],
    borderColor: kineticTokens.colors['primary-container'],
  },
  checkText: { flex: 1, color: kineticTokens.colors['on-surface'], fontSize: 14, lineHeight: 20 },

  summaryCard: {
    backgroundColor: kineticTokens.colors['surface-container'],
    borderRadius: 8,
    borderWidth: 1,
    borderColor: kineticTokens.colors['surface-container-high'],
    padding: 16,
    gap: 12,
  },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  summaryLabel: { color: kineticTokens.colors['on-surface-variant'], fontSize: 14 },
  summaryValue: {
    color: kineticTokens.colors['on-surface'],
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.5,
  },

  cmiInfoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: 'rgba(0,114,238,0.08)',
    borderRadius: 6,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(0,114,238,0.2)',
  },
  cmiInfoText: {
    color: kineticTokens.colors['on-surface-variant'],
    fontSize: 13,
    flex: 1,
    lineHeight: 18,
  },

  webviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'ios' ? 56 : 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: kineticTokens.colors['surface-container-high'],
    backgroundColor: kineticTokens.colors.background,
  },
  webviewTitle: {
    color: kineticTokens.colors['on-surface'],
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
  },

  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255,180,171,0.1)',
    borderRadius: 6,
    padding: 10,
  },
  errorText: { color: kineticTokens.colors.error, fontSize: 13, flex: 1 },
});
