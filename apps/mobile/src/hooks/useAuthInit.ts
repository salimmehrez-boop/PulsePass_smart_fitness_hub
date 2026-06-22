import { useEffect } from 'react';
import { Platform } from 'react-native';
import { useAuthStore } from '../stores/auth';
import { getAccessToken } from '../lib/secureStorage';
import { api } from '../lib/api';
import { getExpoPushToken } from '../lib/notifications';
import { savePushToken } from '../lib/auth';

export function useAuthInit() {
  const { setAuthenticated, setLoading } = useAuthStore();

  useEffect(() => {
    let isMounted = true;

    async function init() {
      try {
        const accessToken = await getAccessToken();

        if (!accessToken) {
          if (isMounted) setLoading(false);
          return;
        }

        const user = (await api.get('/users/me')) as {
          id: string;
          email: string;
          firstName: string | null;
          lastName: string | null;
          role: string;
        };

        if (isMounted) {
          setAuthenticated(user);
        }

        getExpoPushToken()
          .then(token => {
            if (token) {
              savePushToken(token, Platform.OS).catch(() => {});
            }
          })
          .catch(() => {});
      } catch {
        if (isMounted) {
          setAuthenticated(null);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    init();

    return () => {
      isMounted = false;
    };
  }, [setAuthenticated, setLoading]);
}
