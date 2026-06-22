import { useEffect, useRef, useState } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Typography, kineticTokens } from '@pulsepass/ui';
import { getConversation, sendMessage, type Message } from '../../lib/auth';
import { useAuthStore } from '../../stores/auth';

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}

export default function ConversationScreen() {
  const { id: otherUserId } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuthStore();
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const listRef = useRef<FlatList>(null);

  useEffect(() => {
    if (!otherUserId) return;

    getConversation(otherUserId)
      .then(msgs => {
        setMessages(msgs);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [otherUserId]);

  async function handleSend() {
    const content = text.trim();
    if (!content || !otherUserId || sending) return;

    setSending(true);
    setText('');

    try {
      const msg = await sendMessage(otherUserId, content);
      setMessages(prev => [...prev, msg]);
      listRef.current?.scrollToEnd({ animated: true });
    } catch {
      setText(content);
    } finally {
      setSending(false);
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
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={90}
    >
      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.list}
        onLayout={() => listRef.current?.scrollToEnd({ animated: false })}
        renderItem={({ item }) => {
          const isMine = item.senderId === user?.id;
          return (
            <View style={[styles.bubble, isMine ? styles.bubbleMine : styles.bubbleOther]}>
              <Typography
                variant="body"
                color={isMine ? kineticTokens.colors['on-primary'] : kineticTokens.colors['on-surface']}
              >
                {item.content}
              </Typography>
              <Typography
                variant="caption"
                color={
                  isMine
                    ? kineticTokens.colors['on-primary-container']
                    : kineticTokens.colors['on-surface-variant']
                }
              >
                {formatTime(item.createdAt)}
              </Typography>
            </View>
          );
        }}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Typography variant="caption" color={kineticTokens.colors['on-surface-variant']}>
              Commence la conversation !
            </Typography>
          </View>
        }
      />

      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          value={text}
          onChangeText={setText}
          placeholder="Votre message..."
          placeholderTextColor={kineticTokens.colors['on-surface-variant']}
          multiline
          returnKeyType="send"
          onSubmitEditing={handleSend}
          blurOnSubmit={false}
        />
        <TouchableOpacity
          style={[styles.sendBtn, (!text.trim() || sending) && styles.sendBtnDisabled]}
          onPress={handleSend}
          disabled={!text.trim() || sending}
        >
          <Typography
            variant="label"
            color={
              text.trim() && !sending
                ? kineticTokens.colors['on-primary']
                : kineticTokens.colors['on-surface-variant']
            }
          >
            {sending ? '...' : '↑'}
          </Typography>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: kineticTokens.colors.background,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: kineticTokens.colors.background,
  },
  list: {
    padding: kineticTokens.spacing.lg,
    gap: kineticTokens.spacing.sm,
    paddingBottom: kineticTokens.spacing.md,
  },
  emptyState: {
    alignItems: 'center',
    paddingTop: kineticTokens.spacing.xl,
  },
  bubble: {
    maxWidth: '80%',
    padding: kineticTokens.spacing.md,
    borderRadius: kineticTokens.radius.lg,
    gap: kineticTokens.spacing.xs,
  },
  bubbleMine: {
    alignSelf: 'flex-end',
    backgroundColor: kineticTokens.colors.primary,
    borderBottomRightRadius: kineticTokens.radius.sm,
  },
  bubbleOther: {
    alignSelf: 'flex-start',
    backgroundColor: kineticTokens.colors['surface-container-high'],
    borderBottomLeftRadius: kineticTokens.radius.sm,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: kineticTokens.spacing.sm,
    padding: kineticTokens.spacing.md,
    borderTopWidth: 1,
    borderTopColor: kineticTokens.colors['surface-container-high'],
    backgroundColor: kineticTokens.colors['surface-container'],
  },
  input: {
    flex: 1,
    backgroundColor: kineticTokens.colors['surface-container-high'],
    color: kineticTokens.colors['on-surface'],
    borderRadius: kineticTokens.radius.lg,
    padding: kineticTokens.spacing.md,
    fontFamily: kineticTokens.typography.body.fontFamily,
    fontSize: kineticTokens.typography.body.fontSize,
    maxHeight: 120,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: kineticTokens.radius.full,
    backgroundColor: kineticTokens.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: {
    backgroundColor: kineticTokens.colors['surface-container-high'],
  },
});
