interface UseHealthSyncResult {
  error: string | null;
  isLoading: boolean;
  lastSyncAt: Date | null;
  sync: () => Promise<void>;
}

export function useHealthSync(): UseHealthSyncResult {
  return {
    error: null,
    isLoading: false,
    lastSyncAt: null,
    sync: async () => {
      // no-op on web
    },
  };
}
