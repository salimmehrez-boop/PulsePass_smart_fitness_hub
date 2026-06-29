import { api } from './client';
import type { Message, Conversation } from './types';

export async function getConversations(): Promise<Conversation[]> {
  return (await api.get('/messages/conversations')) as Conversation[];
}

export async function getConversation(
  otherUserId: string,
): Promise<Message[]> {
  return (await api.get(
    `/messages/conversations/${otherUserId}`,
  )) as Message[];
}

export async function sendMessage(
  receiverId: string,
  content: string,
): Promise<Message> {
  return (await api.post('/messages', { receiverId, content })) as Message;
}
