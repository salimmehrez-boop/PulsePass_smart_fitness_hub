'use client';

import { useEffect, useState } from 'react';
import { Shell } from '@/components/layout/Shell';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import {
  getConversations,
  getConversation,
  sendMessage,
  type Conversation,
  type Message,
} from '@pulsepass/api-client';
import '@/lib/api';

function ConversationsList({
  conversations,
  activeId,
  onSelect,
  onRefresh,
}: {
  conversations: Conversation[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onRefresh: () => void;
}) {
  return (
    <div className="flex h-full flex-col border-r border-kt-border">
      <div className="border-b border-kt-border p-4">
        <Button onClick={onRefresh} variant="secondary" className="w-full">
          Actualiser
        </Button>
      </div>
      <div className="flex-1 overflow-y-auto">
        {conversations.length === 0 ? (
          <p className="p-4 font-kt-mono text-xs text-kt-on-surface-variant">
            Aucune conversation
          </p>
        ) : (
          conversations.map((c) => (
            <button
              key={c.conversationId}
              onClick={() => onSelect(c.conversationId)}
              className={`w-full border-b border-kt-border p-4 text-left transition-colors hover:bg-kt-surface-high ${
                activeId === c.conversationId ? 'bg-kt-surface-high border-l-2 border-l-kt-primary' : ''
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-kt-primary/20">
                  <span className="font-kt-mono text-sm font-bold text-kt-primary">
                    {c.otherUser.firstName?.[0] ?? c.otherUser.lastName?.[0] ?? '?'}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-kt-body text-sm font-semibold text-white truncate">
                    {c.otherUser.firstName ?? c.otherUser.lastName ?? 'Utilisateur'}
                  </p>
                  <p className="font-kt-mono text-xs text-kt-on-surface-variant truncate">
                    {c.lastMessage.content}
                  </p>
                </div>
                {c.unreadCount > 0 && (
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-kt-primary text-xs font-bold text-kt-on-primary">
                    {c.unreadCount}
                  </span>
                )}
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  );
}

function ChatView({ conversationId, otherUserName }: { conversationId: string; otherUserName: string }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function fetch() {
      try {
        const data = await getConversation(conversationId);
        if (!cancelled) setMessages(data);
      } catch {
        // ignore
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    fetch();
    return () => { cancelled = true; };
  }, [conversationId]);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    const msg = await sendMessage(conversationId, text.trim());
    setMessages((prev) => [...prev, msg]);
    setText('');
  }

  function formatTime(iso: string) {
    return new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  }

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-kt-border px-6 py-4">
        <h3 className="font-kt-display text-lg font-bold text-white">{otherUserName}</h3>
      </div>
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {loading ? (
          <p className="font-kt-mono text-sm text-kt-on-surface-variant">Chargement...</p>
        ) : messages.length === 0 ? (
          <p className="font-kt-mono text-sm text-kt-on-surface-variant">Aucun message</p>
        ) : (
          messages.map((m) => (
            <div key={m.id} className={`flex ${m.senderId === conversationId ? 'justify-start' : 'justify-end'}`}>
              <div className={`max-w-[70%] rounded-2xl px-4 py-3 ${m.senderId === conversationId ? 'bg-kt-surface-high text-kt-on-surface' : 'bg-kt-primary/15 text-kt-on-surface'}`}>
                <p className="font-kt-body text-sm">{m.content}</p>
                <p className="mt-1 text-right font-kt-mono text-xs text-kt-on-surface-variant">{formatTime(m.createdAt)}</p>
              </div>
            </div>
          ))
        )}
      </div>
      <form onSubmit={handleSend} className="flex gap-3 border-t border-kt-border p-4">
        <input type="text" value={text} onChange={(e) => setText(e.target.value)} placeholder="Votre message..."
          className="flex-1 rounded-xl border border-kt-border-bright bg-kt-surface px-4 py-3 font-kt-body text-sm text-kt-on-surface placeholder:text-kt-on-surface-variant focus:border-kt-primary focus:outline-none" />
        <Button type="submit" disabled={!text.trim()}>Envoyer</Button>
      </form>
    </div>
  );
}

export default function MessagesPage() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetch() {
      try {
        const data = await getConversations();
        setConversations(data);
        if (!activeId && data.length > 0) {
          setActiveId(data[0].conversationId);
        }
      } catch {
        // ignore
      } finally {
        setLoading(false);
      }
    }
    fetch();
    // activeId intentionally excluded - only used for initial selection
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const active = conversations.find((c) => c.conversationId === activeId);

  return (
    <Shell>
      <PageHeader
        title="Messages"
        subtitle={loading ? 'Chargement...' : `${conversations.length} conversation${conversations.length > 1 ? 's' : ''}`}
      />
      <div className="flex h-[calc(100vh-10rem)]">
        <div className="w-80 shrink-0">
          <ConversationsList
            conversations={conversations}
            activeId={activeId}
            onSelect={setActiveId}
            onRefresh={async () => {
              const data = await getConversations();
              setConversations(data);
            }}
          />
        </div>
        <div className="flex-1">
          {active ? (
            <ChatView conversationId={active.conversationId} otherUserName={active.otherUser.firstName ?? active.otherUser.lastName ?? 'Utilisateur'} />
          ) : (
            <div className="flex h-full items-center justify-center">
              <p className="font-kt-mono text-sm text-kt-on-surface-variant">Selectionne une conversation</p>
            </div>
          )}
        </div>
      </div>
    </Shell>
  );
}
