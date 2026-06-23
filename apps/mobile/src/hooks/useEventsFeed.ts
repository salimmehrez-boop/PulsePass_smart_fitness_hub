import { useState, useCallback, useRef, useEffect } from 'react';
import { type Event, type EventFilters } from '../types/events';
import { apiClient } from '../lib/auth';
import { connectSocket } from '../lib/socket';

interface EventsFeedState {
  items: Event[];
  nextCursor: string | null;
  loading: boolean;
  refreshing: boolean;
  loadingMore: boolean;
  error: string | null;
}

export function useEventsFeed(filters: Omit<EventFilters, 'cursor' | 'limit'>) {
  const [state, setState] = useState<EventsFeedState>({
    items: [],
    nextCursor: null,
    loading: true,
    refreshing: false,
    loadingMore: false,
    error: null,
  });

  const activeEventIds = useRef<string[]>([]);

  const buildUrl = useCallback(
    (cursor?: string) => {
      const params = new URLSearchParams({ status: 'PUBLISHED' });
      if (filters.category) params.set('category', filters.category);
      if (filters.level) params.set('level', filters.level);
      if (filters.activityType) params.set('activityType', filters.activityType);
      if (filters.search) params.set('search', filters.search);
      if (filters.maxPrice !== undefined) params.set('maxPrice', String(filters.maxPrice));
      if (filters.startFrom) params.set('startFrom', filters.startFrom);
      if (filters.startTo) params.set('startTo', filters.startTo);
      if (filters.sortBy) params.set('sortBy', filters.sortBy);
      if (filters.lat !== undefined) params.set('lat', String(filters.lat));
      if (filters.lng !== undefined) params.set('lng', String(filters.lng));
      if (filters.radiusKm !== undefined) params.set('radiusKm', String(filters.radiusKm));
      if (cursor) params.set('cursor', cursor);
      params.set('limit', '20');
      return `/events?${params.toString()}`;
    },
    [filters]
  );

  const fetch = useCallback(
    async (mode: 'initial' | 'refresh' | 'more' = 'initial', cursor?: string) => {
      setState(prev => ({
        ...prev,
        loading: mode === 'initial',
        refreshing: mode === 'refresh',
        loadingMore: mode === 'more',
        error: null,
      }));

      try {
        const data = await apiClient<{ items: Event[]; nextCursor: string | null }>(
          buildUrl(cursor)
        );

        setState(prev => ({
          ...prev,
          items: mode === 'more' ? [...prev.items, ...data.items] : data.items,
          nextCursor: data.nextCursor,
          loading: false,
          refreshing: false,
          loadingMore: false,
        }));

        return data.items.map(e => e.id);
      } catch {
        setState(prev => ({
          ...prev,
          loading: false,
          refreshing: false,
          loadingMore: false,
          error: 'Impossible de charger les événements.',
        }));
        return [];
      }
    },
    [buildUrl]
  );

  // Subscribe WebSocket for real-time place updates
  useEffect(() => {
    let cleanup: (() => void) | null = null;

    connectSocket()
      .then(socket => {
        const ids = activeEventIds.current;
        if (ids.length > 0) socket.emit('events:watch', ids);

        const handleUpdate = (payload: {
          eventId: string;
          placesLeft: number;
          registeredCount: number;
          isFull: boolean;
        }) => {
          setState(prev => ({
            ...prev,
            items: prev.items.map(e =>
              e.id === payload.eventId
                ? {
                    ...e,
                    placesLeft: payload.placesLeft,
                    registeredCount: payload.registeredCount,
                    status: payload.isFull ? 'FULL' : e.status,
                  }
                : e
            ),
          }));
        };

        socket.on('event:places:update', handleUpdate);

        cleanup = () => {
          socket.emit('events:unwatch', activeEventIds.current);
          socket.off('event:places:update', handleUpdate);
        };
      })
      .catch(() => {/* WebSocket unavailable — silent degradation */});

    return () => { cleanup?.(); };
  }, []);

  // Watch event ids and emit events:watch when list changes
  useEffect(() => {
    setState(prev => {
      const ids = prev.items.map(e => e.id);
      activeEventIds.current = ids;
      return prev;
    });

    connectSocket()
      .then(socket => {
        if (activeEventIds.current.length > 0) {
          socket.emit('events:watch', activeEventIds.current);
        }
      })
      .catch(() => {});
  }, [state.items]);

  const load = useCallback(async () => {
    const ids = await fetch('initial');
    activeEventIds.current = ids;
  }, [fetch]);

  const refresh = useCallback(async () => {
    const ids = await fetch('refresh');
    activeEventIds.current = ids;
  }, [fetch]);

  const loadMore = useCallback(() => {
    if (state.nextCursor && !state.loadingMore) {
      fetch('more', state.nextCursor);
    }
  }, [fetch, state.nextCursor, state.loadingMore]);

  return { ...state, load, refresh, loadMore };
}
