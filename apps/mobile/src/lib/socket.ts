import { io, type Socket } from 'socket.io-client';
import { getAccessToken } from './secureStorage';
import type { Message } from './auth';

const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000';

let socket: Socket | null = null;

export async function connectSocket(): Promise<Socket> {
  if (socket?.connected) return socket;

  const token = await getAccessToken();

  if (socket) {
    socket.disconnect();
    socket = null;
  }

  socket = io(API_URL, {
    path: '/ws',
    auth: { token },
    transports: ['websocket'],
    reconnectionAttempts: 5,
    reconnectionDelay: 2000,
  });

  return socket;
}

export function disconnectSocket(): void {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}

export function onNewMessage(handler: (message: Message) => void): () => void {
  if (!socket) return () => {};
  socket.on('message:new', handler);
  return () => socket?.off('message:new', handler);
}
