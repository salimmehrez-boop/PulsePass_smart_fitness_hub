import { Stack, useRouter, useSegments } from 'expo-router';
import { kineticTokens } from '@pulsepass/ui';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useAuthStore } from '../stores/auth';
import { useAuthInit } from '../hooks/useAuthInit';
import { requestNotificationPermissions } from '../lib/notifications';

const queryClient = new QueryClient();

function AuthGuard({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuthStore();
  const segments = useSegments();
  const router = useRouter();

  useAuthInit();

  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === '(auth)';

    if (!isAuthenticated && !inAuthGroup) {
      router.replace('/login');
    } else if (isAuthenticated && inAuthGroup) {
      router.replace('/(tabs)');
    }
  }, [isAuthenticated, isLoading, segments, router]);

  if (isLoading) {
    return null;
  }

  return <>{children}</>;
}

export default function RootLayout() {
  useEffect(() => {
    requestNotificationPermissions().catch(() => {});
  }, []);

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <AuthGuard>
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="login" options={{ title: 'Connexion' }} />
            <Stack.Screen name="register" options={{ title: 'Inscription' }} />
            <Stack.Screen name="forgot-password" options={{ title: 'Mot de passe oublié' }} />
            <Stack.Screen name="reset-password" options={{ title: 'Nouveau mot de passe' }} />
            <Stack.Screen name="verify-email" options={{ title: 'Vérification email' }} />
            <Stack.Screen name="onboarding-goals" options={{ title: 'Objectifs' }} />
            <Stack.Screen name="onboarding-activities" options={{ title: 'Activités' }} />
            <Stack.Screen name="onboarding-level" options={{ title: 'Niveau' }} />
            <Stack.Screen name="onboarding-frequency" options={{ title: 'Fréquence' }} />
            <Stack.Screen name="purchase-credits" options={{ title: 'Recharger' }} />
            <Stack.Screen name="checkout" options={{ title: 'Paiement' }} />
            <Stack.Screen name="purchase-success" options={{ title: 'Succès' }} />
            <Stack.Screen name="facility/[id]" options={{ title: 'Détail' }} />
            <Stack.Screen name="booking/[id]" options={{ title: 'Réservation' }} />
            <Stack.Screen name="partner/check-in" options={{ title: 'Check-in partenaire' }} />
            <Stack.Screen name="edit-profile" options={{ title: 'Modifier le profil' }} />
            <Stack.Screen name="edit-fitness" options={{ title: 'Profil fitness' }} />
            <Stack.Screen name="buddy-sessions" options={{ title: 'Buddies disponibles' }} />
            <Stack.Screen name="messages/index" options={{ title: 'Messages' }} />
            <Stack.Screen name="messages/[id]" options={{ title: 'Conversation' }} />
            <Stack.Screen name="wallet-history" options={{ title: 'Mon wallet', headerShown: true, headerStyle: { backgroundColor: kineticTokens.colors.background }, headerTintColor: kineticTokens.colors['on-surface'] }} />
            <Stack.Screen name="my-bookings" options={{ title: 'Mes réservations', headerShown: true, headerStyle: { backgroundColor: kineticTokens.colors.background }, headerTintColor: kineticTokens.colors['on-surface'] }} />
            <Stack.Screen name="index" options={{ title: 'Bienvenue' }} />
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          </Stack>
        </AuthGuard>
        <StatusBar style="light" />
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
