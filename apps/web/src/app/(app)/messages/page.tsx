'use client';

import { useEffect, useState, useRef } from 'react';
import { Shell } from '@/components/layout/Shell';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import {
  getConversations,
  getConversation,
  sendMessage,
  type Conversation,
  type Message,
} from '@pulsepass/api-client';
import '@/lib/api';
import { MessageSquare, Send, RefreshCw } from 'lucide-react';

function ConversationsList({
  conversations,
  activeId,
  onSelect,
  onRefresh,
  loading,
}: {
  conversations: Conversation[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onRefresh: () => void;
  loading: boolean;
}) {
  return (
    <div className="flex h-full flex-col border-r border-kt-border">
      <div className="flex items-center justify-between border-b border-kt-border px-4 py-3">
        <p className="font-kt-mono text-xs font-bold uppercase tracking-widest text-kt-on-surface-variant">
          Conversations
        </p>
        <button
          onClick={onRefresh}
          disabled={loading}
          className="flex h-7 w-7 items-center justify-center rounded-lg text-kt-on-surface-variant transition-colors hover:bg-kt-surface-high hover:text-kt-on-surface disabled:opacity-40"
          aria-label="Actualiser"
        >
          <RefreshCw size={13} className={loading ? 'animate-spin' : ''} aria-hidden="true" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        {conversations.length === 0 ? (
          <p className="p-6 text-center font-kt-mono text-xs text-kt-on-surface-variant">
            Aucune conversation
          </p>
        ) : (
          conversations.map((c) => (
            <button
              key={c.conversationId}
              onClick={() => onSelect(c.conversationId)}
              className={`w-full border-b border-kt-border p-4 text-left transition-colors hover:bg-kt-surface-high ${
                activeId === c.conversationId
                  ? 'bg-kt-surface-high border-l-2 border-l-kt-primary'
                  : 'border-l-2 border-l-transparent'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-kt-primary/20">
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
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-kt-primary font-kt-mono text-[10px] font-bold text-kt-on-primary">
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

function ChatView({
  conversationId,
  otherUserName,
}: {
  conversationId: string;
  otherUserName: string;
}) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const data = await getConversation(conversationId);
        if (!cancelled) setMessages(data);
      } catch { /* ignore */ }
      finally { if (!cancelled) setLoading(false); }
    }
    load();
    return () => { cancelled = true; };
  }, [conversationId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim() || sending) return;
    setSending(true);
    try {
      const msg = await sendMessage(conversationId, text.trim());
      setMessages((prev) => [...prev, msg]);
      setText('');
    } catch { /* ignore */ }
    finally { setSending(false); }
  }

  function formatTime(iso: string) {
    return new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  }

  const initials = otherUserName.charAt(0).toUpperCase();

  return (
    <div className="flex h-full flex-col">
      {/* Chat header */}
      <div className="flex items-center gap-3 border-b border-kt-border px-6 py-4">
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-kt-primary/20">
          <span className="font-kt-mono text-sm font-bold text-kt-primary">{initials}</span>
        </div>
        <h3 className="font-kt-display text-base font-bold text-white">{otherUserName}</h3>
        <span className="ml-auto flex h-2 w-2 rounded-full bg-kt-success" aria-label="En ligne" />
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-4 p-6">
        {loading ? (
          <div className="flex h-full items-center justify-center">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-kt-border border-t-kt-primary" aria-label="Chargement" />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex h-full items-center justify-center">
            <p className="font-kt-mono text-sm text-kt-on-surface-variant">Aucun message · démarrez la conversation</p>
          </div>
        ) : (
          messages.map((m) => {
            const isOwn = m.senderId !== conversationId;
            return (
              <div key={m.id} className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}>
                {!isOwn && (
                  <div className="mr-2 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-kt-surface-high font-kt-mono text-xs font-bold text-kt-on-surface-variant">
                    {initials}
                  </div>
                )}
                <div className={`max-w-[72%] ${isOwn ? 'items-end' : 'items-start'} flex flex-col gap-1`}>
                  <div className={`rounded-2xl px-4 py-2.5 ${
                    isOwn
                      ? 'rounded-br-sm bg-kt-primary/15 text-kt-on-surface'
                      : 'rounded-bl-sm bg-kt-surface-high text-kt-on-surface'
                  }`}>
                    <p className="font-kt-body text-sm leading-relaxed">{m.content}</p>
                  </div>
                  <p className="font-kt-mono text-[10px] text-kt-on-surface-variant px-1">
                    {formatTime(m.createdAt)}
                  </p>
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <form
        onSubmit={handleSend}
        className="flex gap-3 border-t border-kt-border bg-kt-surface-mid/40 p-4"
      >
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Votre message..."
          className="flex-1 rounded-xl border border-kt-border bg-kt-surface px-4 py-2.5 font-kt-body text-sm text-kt-on-surface placeholder:text-kt-on-surface-variant focus:border-kt-primary focus:outline-none focus:ring-1 focus:ring-kt-primary/20"
        />
        <Button
          type="submit"
          size="sm"
          leftIcon={<Send size={13} />}
          disabled={!text.trim() || sending}
        >
          {sending ? '...' : 'Envoyer'}
        </Button>
      </form>
    </div>
  );
}

export default function MessagesPage() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const data = await getConversations();
        setConversations(data);
        if (!activeId && data.length > 0) setActiveId(data[0].conversationId);
      } catch { /* ignore */ }
      finally { setLoading(false); }
    }
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleRefresh() {
    setRefreshing(true);
    try {
      const data = await getConversations();
      setConversations(data);
    } catch { /* ignore */ }
    finally { setRefreshing(false); }
  }

  const active = conversations.find((c) => c.conversationId === activeId);

  return (
    <Shell>
      <PageHeader
        title="Messages"
        subtitle={loading ? 'Chargement...' : `${conversations.length} conversation${conversations.length > 1 ? 's' : ''}`}
      />
      <div className="flex h-[calc(100vh-10rem)]">
        <div className="w-72 shrink-0">
          <ConversationsList
            conversations={conversations}
            activeId={activeId}
            onSelect={setActiveId}
            onRefresh={handleRefresh}
            loading={refreshing}
          />
        </div>
        <div className="flex-1 overflow-hidden">
          {active ? (
            <ChatView
              conversationId={active.conversationId}
              otherUserName={active.otherUser.firstName ?? active.otherUser.lastName ?? 'Utilisateur'}
            />
          ) : (
            <div className="flex h-full items-center justify-center">
              <EmptyState
                icon={MessageSquare}
                title="Aucune conversation sélectionnée"
                description="Choisissez une conversation dans la liste pour commencer."
              />
            </div>
          )}
        </div>
      </div>
    </Shell>
  );
}
