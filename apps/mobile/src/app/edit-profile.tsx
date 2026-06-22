import { useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView, TextInput, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { Typography, Button, kineticTokens } from '@pulsepass/ui';
import { useAuthStore } from '../stores/auth';
import { getProfile, updateUser, type UpdateUserInput } from '../lib/auth';

const LANGUAGES = [
  { value: 'fr' as const, label: 'Français' },
  { value: 'en' as const, label: 'English' },
  { value: 'ar' as const, label: 'عربي' },
];

function Field({
  label,
  value,
  onChange,
  placeholder,
  keyboardType,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  keyboardType?: 'default' | 'phone-pad';
}) {
  return (
    <View style={styles.field}>
      <Typography variant="label" color={kineticTokens.colors['on-surface-variant']}>
        {label}
      </Typography>
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={kineticTokens.colors['on-surface-variant']}
        keyboardType={keyboardType ?? 'default'}
        autoCorrect={false}
      />
    </View>
  );
}

export default function EditProfileScreen() {
  const router = useRouter();
  const { user, setAuthenticated } = useAuthStore();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [preferredLanguage, setPreferredLanguage] = useState<'fr' | 'en' | 'ar'>('fr');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getProfile()
      .then(profile => {
        setFirstName(profile.firstName ?? '');
        setLastName(profile.lastName ?? '');
        setPhone(profile.phone ?? '');
        setPreferredLanguage((profile.preferredLanguage as 'fr' | 'en' | 'ar') ?? 'fr');
      })
      .catch(() => {
        setFirstName(user?.firstName ?? '');
        setLastName(user?.lastName ?? '');
      })
      .finally(() => setLoading(false));
  }, [user]);

  async function handleSave() {
    setSaving(true);
    setError(null);

    const input: UpdateUserInput = {};
    if (firstName.trim()) input.firstName = firstName.trim();
    if (lastName.trim()) input.lastName = lastName.trim();
    if (phone.trim()) input.phone = phone.trim();
    input.preferredLanguage = preferredLanguage;

    try {
      const updated = await updateUser(input);
      setAuthenticated({
        id: updated.id,
        email: updated.email,
        firstName: updated.firstName,
        lastName: updated.lastName,
        role: updated.role,
      });
      router.back();
    } catch {
      setError('La mise à jour a échoué. Réessaie.');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={kineticTokens.colors.primary} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Typography variant="headline">Modifier le profil</Typography>

      <Field label="Prénom" value={firstName} onChange={setFirstName} placeholder="Prénom" />
      <Field label="Nom" value={lastName} onChange={setLastName} placeholder="Nom" />
      <Field
        label="Téléphone"
        value={phone}
        onChange={setPhone}
        placeholder="+33 6 12 34 56 78"
        keyboardType="phone-pad"
      />

      <View style={styles.field}>
        <Typography variant="label" color={kineticTokens.colors['on-surface-variant']}>
          Langue
        </Typography>
        <View style={styles.langRow}>
          {LANGUAGES.map(lang => (
            <Button
              key={lang.value}
              title={lang.label}
              variant={preferredLanguage === lang.value ? 'primary' : 'secondary'}
              onPress={() => setPreferredLanguage(lang.value)}
            />
          ))}
        </View>
      </View>

      {error && (
        <Typography variant="caption" color={kineticTokens.colors.error}>
          {error}
        </Typography>
      )}

      <Button
        title={saving ? 'Enregistrement...' : 'Enregistrer'}
        onPress={handleSave}
        disabled={saving}
      />
      <Button title="Annuler" onPress={() => router.back()} variant="ghost" />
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
    gap: kineticTokens.spacing.lg,
    paddingBottom: kineticTokens.spacing.xl * 2,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: kineticTokens.colors.background,
  },
  field: {
    gap: kineticTokens.spacing.sm,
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
  },
  langRow: {
    flexDirection: 'row',
    gap: kineticTokens.spacing.sm,
  },
});
