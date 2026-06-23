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
  Alert,
} from 'react-native';
import { useLocalSearchParams, useNavigation } from 'expo-router';
import { Typography, kineticTokens } from '@pulsepass/ui';
import {
  getConversation,
  sendMessage,
  blockUser,
  reportUser,
  type Message,
  type ReportReason,
} from '../../lib/auth';
import { connectSocket, onNewMessage } from '../../lib/socket';
import { useAuthStore } from '../../stores/auth';

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}

export default function ConversationScreen() {
  const { id: otherUserId } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuthStore();
  const navigation = useNavigation();
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const listRef = useRef<FlatList>(null);

  // Header action menu: report / block
  useEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity onPress={openModerationMenu} style={{ paddingRight: 16 }}>
          <Typography variant="body" color={kineticTokens.colors['on-surface-variant']}>
            ···
          </Typography>
        </TouchableOpacity>
      ),
    });
  }, [navigation, otherUserId]);

  function openModerationMenu() {
    Alert.alert('Options', undefined, [
      { text: 'Signaler', onPress: openReportMenu },
      { text: 'Bloquer', style: 'destructive', onPress: confirmBlock },
      { text: 'Annuler', style: 'cancel' },
    ]);
  }

  function openReportMenu() {
    const REASONS: { label: string; value: ReportReason }[] = [
      { label: 'Spam', value: 'SPAM' },
      { label: 'Harcèlement', value: 'HARASSMENT' },
      { label: 'Contenu inapproprié', value: 'INAPPROPRIATE_CONTENT' },
      { label: 'Faux profil', value: 'FAKE_PROFILE' },
      { label: 'Autre', value: 'OTHER' },
    ];
    Alert.alert(
      'Signaler',
      'Choisissez la raison :',
      [
        ...REASONS.map(r => ({
          text: r.label,
          onPress: () =>
            reportUser(otherUserId!, r.value)
              .then(() =>
                Alert.alert('Signalement envoyé', 'Notre équipe examinera votre signalement.')
              )
              .catch(() => Alert.alert('Erreur', "Impossible d'envoyer le signalement.")),
        })),
        { text: 'Annuler', style: 'cancel' },
      ]
    );
  }

  function confirmBlock() {
    Alert.alert(
      'Bloquer cet utilisateur ?',
      'Vous ne recevrez plus ses messages et il disparaîtra de vos buddy sessions.',
      [
        {
          text: 'Bloquer',
          style: 'destructive',
          onPress: () =>
            blockUser(otherUserId!)
              .then(() => navigation.goBack())
              .catch(() => Alert.alert('Erreur', "Impossible de bloquer cet utilisateur.")),
        },
        { text: 'Annuler', style: 'cancel' },
      ]
    );
  }

  useEffect(() => {
    if (!otherUserId) return;

    getConversation(otherUserId)
      .then(msgs => {
        setMessages(msgs);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [otherUserId]);

  useEffect(() => {
    if (!otherUserId) return;

    let cleanup: (() => void) | undefined;

    connectSocket().then(() => {
      cleanup = onNewMessage(incoming => {
        // Only handle messages from the open conversation
        if (incoming.senderId !== otherUserId) return;
        setMessages(prev => {
          // Deduplicate: the sender already appended optimistically
          if (prev.some(m => m.id === incoming.id)) return prev;
          return [...prev, incoming];
        });
        listRef.current?.scrollToEnd({ animated: true });
      });
    });

    return () => {
      cleanup?.();
    };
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
                color={
                  isMine ? kineticTokens.colors['on-primary'] : kineticTokens.colors['on-surface']
                }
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
