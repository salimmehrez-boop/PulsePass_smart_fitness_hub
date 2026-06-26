import { Stack, useRouter, useSegments } from 'expo-router';
import { kineticTokens } from '@pulsepass/ui';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { ActivityIndicator, View } from 'react-native';
import * as Notifications from 'expo-notifications';
import * as SplashScreen from 'expo-splash-screen';
import { useAuthStore } from '../stores/auth';
import { useAuthInit } from '../hooks/useAuthInit';
import { useHealthSync } from '../hooks/useHealthSync';
import { requestNotificationPermissions } from '../lib/notifications';
import { setupGeofenceNotificationCategory, startGeofencing } from '../lib/geofencing';
import { OfflineBanner } from '../components/OfflineBanner';
import { ErrorBoundary } from '../components/ErrorBoundary';
import {
  registerBackgroundHealthSync,
  unregisterBackgroundHealthSync,
} from '../lib/backgroundSync';

SplashScreen.preventAutoHideAsync().catch(() => {});

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
    },
  },
});

function AuthGuard({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuthStore();
  const segments = useSegments();
  const router = useRouter();

  useAuthInit();

  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === '(auth)';
    const onWelcome = !segments[0] || segments[0] === 'index';

    if (!isAuthenticated && !inAuthGroup && !onWelcome) {
      router.replace('/');
    } else if (isAuthenticated && inAuthGroup) {
      router.replace('/(tabs)');
    } else if (isAuthenticated && onWelcome) {
      router.replace('/(tabs)');
    }
  }, [isAuthenticated, isLoading, segments, router]);

  useHealthSync();

  useEffect(() => {
    if (isAuthenticated) {
      setupGeofenceNotificationCategory().catch(() => {});
      startGeofencing().catch(() => {});
      registerBackgroundHealthSync().catch(() => {});
    } else {
      unregisterBackgroundHealthSync().catch(() => {});
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isLoading) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [isLoading]);

  if (isLoading) {
    return (
      <View
        style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: kineticTokens.colors.background }}
      >
        <ActivityIndicator size="large" color={kineticTokens.colors.primary} />
      </View>
    );
  }

  return <>{children}</>;
}

export default function RootLayout() {
  const router = useRouter();
  const responseListener = useRef<Notifications.Subscription | null>(null);

  useEffect(() => {
    requestNotificationPermissions().catch(() => {});
    setupGeofenceNotificationCategory().catch(() => {});

    responseListener.current = Notifications.addNotificationResponseReceivedListener(response => {
      const data = response.notification.request.content.data as
        | { bookingId?: string; screen?: string; activityId?: string; connectionId?: string; type?: string }
        | undefined;

      if (data?.screen === 'access-pass' && data.bookingId) {
        router.push(`/access-pass/${data.bookingId}`);
      } else if (data?.activityId && (data.type === 'ACTIVITY_INVITED' || data.type === 'ACTIVITY_ACCEPTED' || data.type === 'ACTIVITY_JOINED' || data.type === 'ACTIVITY_JOIN_REQUEST' || data.type === 'ACTIVITY_APPROVED' || data.type === 'ACTIVITY_CANCELLED')) {
        router.push(`/activities/${data.activityId}` as never);
      } else if (data?.type === 'BUDDY_REQUEST' || data?.type === 'BUDDY_ACCEPTED') {
        router.push('/buddy-connections' as never);
      }
    });

    return () => {
      if (responseListener.current) {
        Notifications.removeNotificationSubscription(responseListener.current);
      }
    };
  }, [router]);

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <ErrorBoundary>
        <AuthGuard>
          <OfflineBanner />
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="(auth)/login" options={{ title: 'Connexion' }} />
            <Stack.Screen name="(auth)/register" options={{ title: 'Inscription' }} />
            <Stack.Screen name="(auth)/forgot-password" options={{ title: 'Mot de passe oublié' }} />
            <Stack.Screen name="(auth)/reset-password" options={{ title: 'Nouveau mot de passe' }} />
            <Stack.Screen name="(auth)/onboarding-goals" options={{ title: 'Objectifs' }} />
            <Stack.Screen name="(auth)/onboarding-activities" options={{ title: 'Activités' }} />
            <Stack.Screen name="(auth)/onboarding-level" options={{ title: 'Niveau' }} />
            <Stack.Screen name="(auth)/onboarding-frequency" options={{ title: 'Fréquence' }} />
            <Stack.Screen name="purchase-credits" options={{ title: 'Recharger' }} />
            <Stack.Screen name="checkout" options={{ title: 'Paiement' }} />
            <Stack.Screen name="purchase-success" options={{ title: 'Succès' }} />
            <Stack.Screen name="verify-email" options={{ title: 'Vérification email' }} />
            <Stack.Screen name="index" options={{ title: 'Bienvenue' }} />
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="facility/[id]" options={{ title: 'Détail' }} />
            <Stack.Screen name="booking/[id]" options={{ title: 'Réservation' }} />
            <Stack.Screen name="access-pass/[id]" options={{ title: "Pass d'accès" }} />
            <Stack.Screen name="partner/check-in" options={{ title: 'Check-in partenaire' }} />
            <Stack.Screen name="partner/dashboard" options={{ title: 'Dashboard partenaire' }} />
            <Stack.Screen name="partner/slots" options={{ title: 'Créneaux partenaire' }} />
            <Stack.Screen name="partner/check-ins" options={{ title: 'Check-ins partenaire' }} />
            <Stack.Screen name="partner/payouts" options={{ title: 'Versements partenaire' }} />
            <Stack.Screen name="partner/facilities" options={{ title: 'Paramètres salles' }} />
            <Stack.Screen name="edit-profile" options={{ title: 'Modifier le profil' }} />
            <Stack.Screen name="edit-fitness" options={{ title: 'Profil fitness' }} />
            <Stack.Screen
              name="wearables"
              options={{
                title: 'Appareils connectés',
                headerShown: true,
                headerStyle: { backgroundColor: kineticTokens.colors.background },
                headerTintColor: kineticTokens.colors['on-surface'],
              }}
            />
            <Stack.Screen name="buddy-sessions" options={{ title: 'Buddies disponibles' }} />
            <Stack.Screen name="(tabs)/events" options={{ title: 'Événements', headerShown: false }} />
            <Stack.Screen name="messages/index" options={{ title: 'Messages' }} />
            <Stack.Screen name="messages/[id]" options={{ title: 'Conversation' }} />
            <Stack.Screen
              name="wallet-history"
              options={{
                title: 'Mon wallet',
                headerShown: true,
                headerStyle: { backgroundColor: kineticTokens.colors.background },
                headerTintColor: kineticTokens.colors['on-surface'],
              }}
            />
            <Stack.Screen
              name="my-bookings"
              options={{
                title: 'Mes réservations',
                headerShown: true,
                headerStyle: { backgroundColor: kineticTokens.colors.background },
                headerTintColor: kineticTokens.colors['on-surface'],
              }}
            />
            <Stack.Screen
              name="my-tickets"
              options={{
                title: 'Mes billets',
                headerShown: false,
              }}
            />
            <Stack.Screen name="strava" options={{ title: 'Strava', headerShown: false }} />
            <Stack.Screen name="events/[id]/index" options={{ title: 'Événement', headerShown: false }} />
            <Stack.Screen name="events/[id]/register" options={{ title: 'Inscription', headerShown: false }} />
            <Stack.Screen name="events/[id]/pass" options={{ title: 'Mon Pass', headerShown: false }} />
            <Stack.Screen name="events/[id]/wall" options={{ title: 'Mur communautaire', headerShown: false }} />
            <Stack.Screen name="events/[id]/carpool" options={{ title: 'Covoiturage', headerShown: false }} />
            <Stack.Screen name="events/[id]/training-pack" options={{ title: 'Pack Entraînement', headerShown: false }} />
            <Stack.Screen name="tournaments/index" options={{ title: 'Ligues & Tournois', headerShown: false }} />
            <Stack.Screen name="tournaments/create" options={{ title: 'Créer un tournoi', headerShown: false }} />
            <Stack.Screen name="tournaments/[id]" options={{ title: 'Tournoi', headerShown: false }} />
            <Stack.Screen name="tournaments/[id]/score" options={{ title: 'Saisir score', headerShown: false }} />
            <Stack.Screen name="activities/create" options={{ headerShown: false }} />
            <Stack.Screen name="activities/[id]/index" options={{ headerShown: false }} />
            <Stack.Screen name="activities/[id]/participants" options={{ headerShown: false }} />
            <Stack.Screen name="buddy-connections/index" options={{ headerShown: false }} />
            <Stack.Screen name="buddy-connections/search" options={{ headerShown: false }} />
          </Stack>
          <StatusBar style="light" />
        </AuthGuard>
        </ErrorBoundary>
      </QueryClientProvider>
      </SafeAreaProvider>
  );
}
