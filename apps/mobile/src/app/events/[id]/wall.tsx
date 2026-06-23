import { useState, useCallback, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Image,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Typography, kineticTokens } from '@pulsepass/ui';
import { MaterialIcons } from '@expo/vector-icons';
import { api } from '../../../lib/api';
import { connectSocket } from '../../../lib/socket';
import type { Socket } from 'socket.io-client';

// ─── Design tokens ────────────────────────────────────────────────────────────

const BG = '#131313';
const SURFACE = '#201f1f';
const STROKE = '#333333';
const LIME = '#ccff00';
const ON_SURFACE = '#e5e2e1';
const ON_VAR = '#c4c9ac';

// ─── Types ───────────────────────────────────────────────────────────────────

interface Author {
  id: string;
  firstName: string | null;
  lastName: string | null;
  avatarUrl: string | null;
}

interface Reply {
  id: string;
  content: string;
  createdAt: string;
  author: Author;
}

interface Post {
  id: string;
  content: string;
  photoUrls: string[];
  likes: number;
  createdAt: string;
  author: Author;
  replies: Reply[];
  _count: { replies: number };
}

interface LeaderboardEntry {
  id: string;
  userId: string;
  firstName: string | null;
  lastName: string | null;
  avatarUrl: string | null;
  distanceKm: number;
}

type WallTab = 'recent' | 'popular' | 'organizer';

// ─── Helpers ─────────────────────────────────────────────────────────────────

function authorName(a: Author) {
  return [a.firstName, a.lastName].filter(Boolean).join(' ') || 'Participant';
}

function timeAgo(iso: string) {
  const ms = Date.now() - new Date(iso).getTime();
  const m = Math.floor(ms / 60_000);
  if (m < 1) return "À l'instant";
  if (m < 60) return `Il y a ${m} min`;
  const h = Math.floor(m / 60);
  if (h < 24) return `Il y a ${h}h`;
  return `Il y a ${Math.floor(h / 24)}j`;
}

function isWallClosed(endAt: string | null) {
  if (!endAt) return false;
  return Date.now() - new Date(endAt).getTime() > 48 * 60 * 60 * 1000;
}

// ─── Avatar ──────────────────────────────────────────────────────────────────

function Avatar({ author, size = 36 }: { author: Author; size?: number }) {
  const initials =
    [author.firstName?.[0], author.lastName?.[0]].filter(Boolean).join('').toUpperCase() || '?';
  if (author.avatarUrl) {
    return (
      <Image
        source={{ uri: author.avatarUrl }}
        style={{ width: size, height: size, borderRadius: size / 2 }}
      />
    );
  }
  return (
    <View style={[styles.avatarPlaceholder, { width: size, height: size, borderRadius: size / 2 }]}>
      <Typography
        variant="label"
        style={{ color: '#000', fontSize: size * 0.36, fontWeight: '700' }}
      >
        {initials}
      </Typography>
    </View>
  );
}

// ─── Leaderboard ─────────────────────────────────────────────────────────────

function Leaderboard({ entries }: { entries: LeaderboardEntry[] }) {
  if (entries.length === 0) return null;
  const top3 = entries.slice(0, 3);
  const rankColors = [LIME, ON_VAR, ON_VAR];

  return (
    <View style={lbStyles.section}>
      <View style={lbStyles.header}>
        <View style={lbStyles.headerLeft}>
          <MaterialIcons name="emoji-events" size={16} color={LIME} />
          <Text style={lbStyles.title}>TRAINING LEADERBOARD</Text>
        </View>
        <View style={lbStyles.stravaBadge}>
          <MaterialIcons name="sync" size={10} color="#000" />
          <Text style={lbStyles.stravaText}>STRAVA SYNCED</Text>
        </View>
      </View>

      {top3.map((entry, index) => (
        <View key={entry.id} style={lbStyles.row}>
          <Text style={[lbStyles.rank, { color: rankColors[index] }]}>
            {String(index + 1).padStart(2, '0')}
          </Text>
          <View style={lbStyles.avatarCircle}>
            <Text style={lbStyles.avatarText}>
              {[entry.firstName?.[0], entry.lastName?.[0]].filter(Boolean).join('').toUpperCase() || '?'}
            </Text>
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={lbStyles.name}>
              {[entry.firstName, entry.lastName].filter(Boolean).join(' ') || 'Participant'}
            </Text>
            <Text style={lbStyles.sub}>{(entry.distanceKm * 1000).toFixed(0)} M / SEMAINE</Text>
          </View>
          <View style={{ alignItems: 'flex-end', gap: 2 }}>
            <Text style={lbStyles.stat}>{entry.distanceKm.toFixed(3).replace('.', ',')}m</Text>
            <Text style={lbStyles.sub}>ÉLÉVATION</Text>
          </View>
        </View>
      ))}

      <TouchableOpacity style={lbStyles.viewAllBtn}>
        <Text style={lbStyles.viewAllText}>VOIR TOUS LES PARTICIPANTS</Text>
      </TouchableOpacity>
    </View>
  );
}

const lbStyles = StyleSheet.create({
  section: {
    backgroundColor: SURFACE,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: STROKE,
    margin: 16,
    padding: 16,
    gap: 14,
  },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  title: { color: ON_SURFACE, fontSize: 12, fontWeight: '800', letterSpacing: 0.8 },
  stravaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: LIME,
    borderRadius: 9999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  stravaText: { color: '#000', fontSize: 8, fontWeight: '800', letterSpacing: 0.5 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: STROKE,
    paddingTop: 10,
  },
  rank: { fontSize: 18, fontWeight: '800', width: 28 },
  avatarCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: LIME,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: '#000', fontSize: 13, fontWeight: '800' },
  name: { color: ON_SURFACE, fontSize: 13, fontWeight: '700' },
  sub: { color: ON_VAR, fontSize: 9, fontWeight: '700', letterSpacing: 0.5 },
  stat: { color: ON_SURFACE, fontSize: 16, fontWeight: '800' },
  viewAllBtn: {
    borderWidth: 1,
    borderColor: STROKE,
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 4,
  },
  viewAllText: { color: ON_SURFACE, fontSize: 11, fontWeight: '800', letterSpacing: 0.8 },
});

// ─── CarpoolCard ─────────────────────────────────────────────────────────────

function CarpoolCard() {
  const [enabled, setEnabled] = useState(false);
  return (
    <View style={cpStyles.card}>
      <View style={cpStyles.header}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={cpStyles.title}>SMART CARPOOLING</Text>
          <Text style={cpStyles.sub}>
            Rejoignez d&apos;autres participants pour réduire l&apos;empreinte carbone.
          </Text>
        </View>
        <TouchableOpacity
          style={[cpStyles.toggle, enabled && cpStyles.toggleOn]}
          onPress={() => setEnabled(e => !e)}
        >
          <View style={[cpStyles.toggleKnob, enabled && cpStyles.toggleKnobOn]} />
        </TouchableOpacity>
      </View>
      {enabled && (
        <View style={cpStyles.btns}>
          <TouchableOpacity style={cpStyles.btnOutline}>
            <Text style={cpStyles.btnOutlineText}>PROPOSER UN TRAJET</Text>
          </TouchableOpacity>
          <TouchableOpacity style={cpStyles.btnFilled}>
            <Text style={cpStyles.btnFilledText}>TROUVER UN TRAJET</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const cpStyles = StyleSheet.create({
  card: {
    backgroundColor: SURFACE,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: STROKE,
    marginHorizontal: 16,
    padding: 16,
    gap: 12,
  },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  title: { color: ON_SURFACE, fontSize: 13, fontWeight: '800', letterSpacing: 0.5 },
  sub: { color: ON_VAR, fontSize: 12, lineHeight: 17 },
  toggle: {
    width: 44,
    height: 24,
    borderRadius: 12,
    backgroundColor: STROKE,
    justifyContent: 'center',
    padding: 2,
  },
  toggleOn: { backgroundColor: LIME },
  toggleKnob: { width: 20, height: 20, borderRadius: 10, backgroundColor: ON_VAR },
  toggleKnobOn: { backgroundColor: '#000', alignSelf: 'flex-end' },
  btns: { flexDirection: 'row', gap: 10 },
  btnOutline: {
    flex: 1,
    borderWidth: 1,
    borderColor: LIME,
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
  },
  btnOutlineText: { color: LIME, fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  btnFilled: { flex: 1, backgroundColor: LIME, borderRadius: 8, paddingVertical: 12, alignItems: 'center' },
  btnFilledText: { color: '#000', fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
});

// ─── ReplyItem ───────────────────────────────────────────────────────────────

function ReplyItem({
  reply,
  onDelete,
  myId,
}: {
  reply: Reply;
  onDelete: (id: string) => void;
  myId: string;
}) {
  return (
    <View style={styles.replyItem}>
      <Avatar author={reply.author} size={26} />
      <View style={styles.replyBubble}>
        <Typography variant="label" style={styles.replyAuthor}>
          {authorName(reply.author)}
        </Typography>
        <Typography variant="body" style={styles.replyContent}>
          {reply.content}
        </Typography>
      </View>
      {reply.author.id === myId && (
        <TouchableOpacity onPress={() => onDelete(reply.id)} style={styles.deleteBtn}>
          <MaterialIcons name="close" size={12} color={ON_VAR} />
        </TouchableOpacity>
      )}
    </View>
  );
}

// ─── PostCard ────────────────────────────────────────────────────────────────

function PostCard({
  post,
  myId,
  onLike,
  onReply,
  onDeletePost,
  onDeleteReply,
}: {
  post: Post;
  myId: string;
  onLike: (postId: string) => void;
  onReply: (postId: string) => void;
  onDeletePost: (postId: string) => void;
  onDeleteReply: (postId: string, replyId: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);

  return (
    <View style={styles.postCard}>
      <View style={styles.postHeader}>
        <Avatar author={post.author} />
        <View style={{ flex: 1, gap: 1 }}>
          <Text style={styles.postAuthor}>{authorName(post.author)}</Text>
          <Text style={styles.postTime}>{timeAgo(post.createdAt)}</Text>
        </View>
        {post.author.id === myId && (
          <TouchableOpacity onPress={() => onDeletePost(post.id)} style={styles.deleteBtn}>
            <MaterialIcons name="delete-outline" size={16} color={ON_VAR} />
          </TouchableOpacity>
        )}
      </View>

      <Text style={styles.postContent}>{post.content}</Text>

      {post.photoUrls.length > 0 && (
        <View style={styles.photoGrid}>
          {post.photoUrls.slice(0, 3).map(url => (
            <Image key={url} source={{ uri: url }} style={styles.photoThumb} />
          ))}
        </View>
      )}

      <View style={styles.postActions}>
        <TouchableOpacity style={styles.actionBtn} onPress={() => onLike(post.id)}>
          <MaterialIcons name="favorite-border" size={16} color={LIME} />
          <Text style={styles.actionText}>{post.likes}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionBtn} onPress={() => onReply(post.id)}>
          <MaterialIcons name="chat-bubble-outline" size={16} color={ON_VAR} />
          <Text style={styles.actionText}>{post._count.replies}</Text>
        </TouchableOpacity>

        {post._count.replies > 0 && (
          <TouchableOpacity style={styles.actionBtn} onPress={() => setExpanded(e => !e)}>
            <MaterialIcons
              name={expanded ? 'expand-less' : 'expand-more'}
              size={16}
              color={ON_VAR}
            />
            <Text style={styles.actionText}>{expanded ? 'Masquer' : 'Voir les réponses'}</Text>
          </TouchableOpacity>
        )}
      </View>

      {expanded && post.replies.length > 0 && (
        <View style={styles.repliesSection}>
          {post.replies.map(r => (
            <ReplyItem
              key={r.id}
              reply={r}
              myId={myId}
              onDelete={replyId => onDeleteReply(post.id, replyId)}
            />
          ))}
        </View>
      )}
    </View>
  );
}

// ─── Main Screen ─────────────────────────────────────────────────────────────

export default function WallScreen() {
  const { id: eventId } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const [posts, setPosts] = useState<Post[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [newContent, setNewContent] = useState('');
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyContent, setReplyContent] = useState('');
  const [myId, setMyId] = useState('');
  const [activeTab, setActiveTab] = useState<WallTab>('recent');
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [eventEndAt, setEventEndAt] = useState<string | null>(null);
  const [eventTitle, setEventTitle] = useState<string>('MUR COMMUNAUTAIRE');
  const socketRef = useRef<Socket | null>(null);

  const fetchPosts = useCallback(
    async (cursor?: string) => {
      if (!eventId) return;
      if (cursor) setLoadingMore(true);
      else setLoading(true);
      setError(null);

      try {
        const params = new URLSearchParams();
        if (cursor) params.set('cursor', cursor);
        if (activeTab === 'popular') params.set('sortBy', 'popular');
        if (activeTab === 'organizer') params.set('organizerOnly', 'true');

        const url = `/events/${eventId}/wall${params.toString() ? `?${params.toString()}` : ''}`;
        const data = (await api.get(url)) as { posts: Post[]; nextCursor: string | null };
        if (cursor) {
          setPosts(prev => [...prev, ...data.posts]);
        } else {
          setPosts(data.posts);
        }
        setNextCursor(data.nextCursor);
      } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : 'Erreur de chargement.';
        setError(msg);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [eventId, activeTab]
  );

  const fetchLeaderboard = useCallback(async () => {
    if (!eventId) return;
    try {
      const data = (await api.get(`/events/${eventId}/wall/leaderboard`)) as {
        leaderboard: LeaderboardEntry[];
      };
      setLeaderboard(data.leaderboard);
    } catch {
      /* silent */
    }
  }, [eventId]);

  const fetchEvent = useCallback(async () => {
    if (!eventId) return;
    try {
      const data = (await api.get(`/events/${eventId}`)) as { endAt: string; title: string };
      setEventEndAt(data.endAt);
      setEventTitle(data.title);
    } catch {
      /* silent */
    }
  }, [eventId]);

  useEffect(() => {
    fetchPosts();
    fetchLeaderboard();
    fetchEvent();
  }, [fetchPosts, fetchLeaderboard, fetchEvent]);

  useEffect(() => {
    api
      .get('/users/me')
      .then((u: unknown) => {
        if (u && typeof u === 'object' && 'id' in u) setMyId((u as { id: string }).id);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!eventId) return;

    connectSocket()
      .then(socket => {
        socketRef.current = socket;
        socket.emit('wall:watch', eventId);

        const handleNew = (post: Post) => {
          if (activeTab === 'recent' || activeTab === 'organizer') {
            setPosts(prev =>
              activeTab === 'organizer' && post.author.id !== myId ? prev : [post, ...prev]
            );
          }
        };
        const handleLike = ({ postId, likes }: { postId: string; likes: number }) => {
          setPosts(prev => prev.map(p => (p.id === postId ? { ...p, likes } : p)));
        };
        const handleDelete = ({ postId }: { postId: string }) => {
          setPosts(prev => prev.filter(p => p.id !== postId));
        };
        const handleReply = ({ postId, reply }: { postId: string; reply: Reply }) => {
          setPosts(prev =>
            prev.map(p =>
              p.id === postId
                ? {
                    ...p,
                    replies: [...p.replies, reply],
                    _count: { replies: p._count.replies + 1 },
                  }
                : p
            )
          );
        };

        socket.on('event:wall:new', handleNew);
        socket.on('event:wall:like', handleLike);
        socket.on('event:wall:delete', handleDelete);
        socket.on('event:wall:reply', handleReply);

        return () => {
          socket.emit('events:unwatch', eventId);
          socket.off('event:wall:new', handleNew);
          socket.off('event:wall:like', handleLike);
          socket.off('event:wall:delete', handleDelete);
          socket.off('event:wall:reply', handleReply);
        };
      })
      .catch(() => {});

    return () => {
      if (socketRef.current) {
        socketRef.current.emit('wall:unwatch', eventId);
      }
    };
  }, [eventId, activeTab, myId]);

  const handlePost = useCallback(async () => {
    if (!newContent.trim() || !eventId) return;
    setPosting(true);
    try {
      const post = (await api.post(`/events/${eventId}/wall`, {
        content: newContent.trim(),
      })) as Post;
      setPosts(prev => [post, ...prev]);
      setNewContent('');
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Erreur lors de la publication.');
    } finally {
      setPosting(false);
    }
  }, [newContent, eventId]);

  const handleReply = useCallback(async () => {
    if (!replyContent.trim() || !replyingTo || !eventId) return;
    setPosting(true);
    try {
      const reply = (await api.post(`/events/${eventId}/wall/${replyingTo}/replies`, {
        content: replyContent.trim(),
      })) as Reply;
      setPosts(prev =>
        prev.map(p =>
          p.id === replyingTo
            ? { ...p, replies: [...p.replies, reply], _count: { replies: p._count.replies + 1 } }
            : p
        )
      );
      setReplyingTo(null);
      setReplyContent('');
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Erreur lors de la réponse.');
    } finally {
      setPosting(false);
    }
  }, [replyContent, replyingTo, eventId]);

  const handleLike = useCallback(
    async (postId: string) => {
      if (!eventId) return;
      try {
        const result = (await api.post(`/events/${eventId}/wall/${postId}/like`, {})) as {
          likes: number;
        };
        setPosts(prev => prev.map(p => (p.id === postId ? { ...p, likes: result.likes } : p)));
      } catch (_e: unknown) {
        /* silent */
      }
    },
    [eventId]
  );

  const handleDeletePost = useCallback(
    async (postId: string) => {
      if (!eventId) return;
      try {
        await (api as unknown as { delete: (url: string) => Promise<unknown> }).delete(
          `/events/${eventId}/wall/${postId}`
        );
        setPosts(prev => prev.filter(p => p.id !== postId));
      } catch (_e: unknown) {
        /* silent */
      }
    },
    [eventId]
  );

  const handleDeleteReply = useCallback(
    async (postId: string, replyId: string) => {
      if (!eventId) return;
      try {
        await (api as unknown as { delete: (url: string) => Promise<unknown> }).delete(
          `/events/${eventId}/wall/${postId}/replies/${replyId}`
        );
        setPosts(prev =>
          prev.map(p =>
            p.id === postId
              ? {
                  ...p,
                  replies: p.replies.filter(r => r.id !== replyId),
                  _count: { replies: p._count.replies - 1 },
                }
              : p
          )
        );
      } catch (_e: unknown) {
        /* silent */
      }
    },
    [eventId]
  );

  const renderPost = useCallback(
    ({ item }: { item: Post }) => (
      <PostCard
        post={item}
        myId={myId}
        onLike={handleLike}
        onReply={setReplyingTo}
        onDeletePost={handleDeletePost}
        onDeleteReply={handleDeleteReply}
      />
    ),
    [myId, handleLike, handleDeletePost, handleDeleteReply]
  );

  const wallClosed = isWallClosed(eventEndAt);

  const ListHeader = (
    <>
      <Leaderboard entries={leaderboard} />
      <CarpoolCard />
      {/* Wall section header */}
      <View style={wallHdrStyles.row}>
        <Text style={wallHdrStyles.title}>MUR ÉPHÉMÈRE</Text>
        <View style={wallHdrStyles.liveBadge}>
          <View style={wallHdrStyles.liveDot} />
          <Text style={wallHdrStyles.liveText}>{posts.length} LIVE</Text>
        </View>
      </View>
      {/* Tabs */}
      <View style={styles.tabs}>
        {(['recent', 'popular', 'organizer'] as WallTab[]).map(tab => (
          <TouchableOpacity
            key={tab}
            style={[styles.tab, activeTab === tab && styles.tabActive]}
            onPress={() => setActiveTab(tab)}
          >
            <Typography
              variant="label"
              style={[styles.tabText, activeTab === tab && styles.tabTextActive]}
            >
              {tab === 'recent' ? 'RÉCENT' : tab === 'popular' ? 'POPULAIRE' : 'ORGANISATEUR'}
            </Typography>
          </TouchableOpacity>
        ))}
      </View>
      {wallClosed && (
        <View style={styles.closedBanner}>
          <MaterialIcons name="lock-outline" size={16} color={ON_VAR} />
          <Typography variant="body" style={styles.closedText}>
            Mur fermé — l&apos;événement est terminé depuis plus de 48h.
          </Typography>
        </View>
      )}
    </>
  );

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.headerBtn} onPress={() => router.back()}>
          <MaterialIcons name="arrow-back" size={22} color={ON_SURFACE} />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {eventTitle.toUpperCase()}
        </Text>
        <TouchableOpacity style={styles.headerBtn} onPress={() => fetchPosts()}>
          <MaterialIcons name="refresh" size={20} color={ON_SURFACE} />
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={LIME} />
        </View>
      ) : error && posts.length === 0 ? (
        <View style={styles.centered}>
          <MaterialIcons name="error-outline" size={40} color={kineticTokens.colors.error} />
          <Typography variant="body" style={styles.errorText}>
            {error}
          </Typography>
          <TouchableOpacity onPress={() => fetchPosts()} style={styles.retryBtn}>
            <Typography variant="label" style={styles.retryText}>
              RÉESSAYER
            </Typography>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={posts}
          keyExtractor={p => p.id}
          renderItem={renderPost}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={ListHeader}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <MaterialIcons name="forum" size={48} color={ON_VAR} />
              <Typography variant="body" style={styles.emptyText}>
                Aucun post pour l&apos;instant.
              </Typography>
              <Typography variant="label" style={styles.emptySubText}>
                Soyez le premier à partager !
              </Typography>
            </View>
          }
          onEndReached={() => {
            if (nextCursor && !loadingMore) fetchPosts(nextCursor);
          }}
          onEndReachedThreshold={0.3}
          ListFooterComponent={
            loadingMore ? (
              <ActivityIndicator size="small" color={LIME} style={{ margin: 16 }} />
            ) : null
          }
        />
      )}

      {/* Compose / Reply box */}
      {!wallClosed && (
        <View style={styles.composeBox}>
          {replyingTo && (
            <View style={styles.replyingBanner}>
              <Typography variant="label" style={styles.replyingText}>
                Répondre à un post
              </Typography>
              <TouchableOpacity
                onPress={() => {
                  setReplyingTo(null);
                  setReplyContent('');
                }}
              >
                <MaterialIcons name="close" size={14} color={ON_VAR} />
              </TouchableOpacity>
            </View>
          )}
          <View style={styles.inputRow}>
            <TextInput
              style={styles.textInput}
              placeholder={replyingTo ? 'Votre réponse…' : 'Partagez quelque chose…'}
              placeholderTextColor={ON_VAR}
              value={replyingTo ? replyContent : newContent}
              onChangeText={replyingTo ? setReplyContent : setNewContent}
              multiline
              maxLength={replyingTo ? 1000 : 2000}
            />
            <TouchableOpacity style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
              <MaterialIcons name="photo-camera" size={20} color={ON_VAR} />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.sendBtn, posting && { opacity: 0.5 }]}
              onPress={replyingTo ? handleReply : handlePost}
              disabled={posting}
            >
              {posting ? (
                <ActivityIndicator size="small" color="#000" />
              ) : (
                <MaterialIcons name="send" size={18} color="#000" />
              )}
            </TouchableOpacity>
          </View>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

// ─── Wall section header styles ───────────────────────────────────────────────

const wallHdrStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  title: { color: ON_SURFACE, fontSize: 13, fontWeight: '800', letterSpacing: 0.8 },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,82,82,0.12)',
    borderRadius: 9999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: 'rgba(255,82,82,0.3)',
  },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#ff5252' },
  liveText: { color: '#ff5252', fontSize: 9, fontWeight: '800', letterSpacing: 0.5 },
});

// ─── Styles ──────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BG },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 32 },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'ios' ? 56 : 48,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: STROKE,
    backgroundColor: BG,
  },
  headerBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: SURFACE,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: STROKE,
  },
  headerTitle: {
    flex: 1,
    color: ON_SURFACE,
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 1.5,
    textAlign: 'center',
    marginHorizontal: 8,
  },

  tabs: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: BG,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: SURFACE,
  },
  tabActive: { backgroundColor: LIME },
  tabText: { color: ON_VAR, fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  tabTextActive: { color: '#000' },

  closedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255,82,82,0.06)',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,82,82,0.1)',
  },
  closedText: { flex: 1, color: kineticTokens.colors.error, fontSize: 12 },

  list: { paddingBottom: 16, gap: 0 },

  postCard: {
    backgroundColor: SURFACE,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: STROKE,
    padding: 14,
    gap: 10,
    marginHorizontal: 16,
    marginBottom: 12,
  },
  postHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatarPlaceholder: {
    backgroundColor: LIME,
    alignItems: 'center',
    justifyContent: 'center',
  },
  postAuthor: { color: ON_SURFACE, fontSize: 13, fontWeight: '700' },
  postTime: { color: ON_VAR, fontSize: 10, letterSpacing: 0.3 },
  postContent: { color: ON_SURFACE, fontSize: 14, lineHeight: 20 },
  deleteBtn: { width: 28, height: 28, alignItems: 'center', justifyContent: 'center' },

  photoGrid: { flexDirection: 'row', gap: 4 },
  photoThumb: {
    width: 80,
    height: 80,
    borderRadius: 6,
    backgroundColor: STROKE,
  },

  postActions: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  actionBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  actionText: { color: ON_VAR, fontSize: 12 },

  repliesSection: {
    gap: 8,
    paddingTop: 4,
    borderTopWidth: 1,
    borderTopColor: STROKE,
  },
  replyItem: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  replyBubble: {
    flex: 1,
    backgroundColor: '#2a2a2a',
    borderRadius: 8,
    padding: 8,
    gap: 2,
  },
  replyAuthor: { color: ON_SURFACE, fontSize: 11, fontWeight: '700' },
  replyContent: { color: ON_SURFACE, fontSize: 12, lineHeight: 17 },

  emptyState: { alignItems: 'center', gap: 8, padding: 40 },
  emptyText: { color: ON_VAR, textAlign: 'center' },
  emptySubText: { color: ON_VAR, fontSize: 10, letterSpacing: 0.5 },
  errorText: { color: ON_VAR, textAlign: 'center' },
  retryBtn: { backgroundColor: LIME, paddingHorizontal: 20, paddingVertical: 10, borderRadius: 8 },
  retryText: { color: '#000', fontWeight: '800', fontSize: 11, letterSpacing: 0.8 },

  composeBox: {
    borderTopWidth: 1,
    borderTopColor: STROKE,
    backgroundColor: SURFACE,
    paddingBottom: Platform.OS === 'ios' ? 28 : 12,
    paddingTop: 8,
    paddingHorizontal: 12,
    gap: 4,
  },
  replyingBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
    paddingBottom: 4,
  },
  replyingText: { color: ON_VAR, fontSize: 10, letterSpacing: 0.5 },
  inputRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  textInput: {
    flex: 1,
    minHeight: 44,
    maxHeight: 100,
    backgroundColor: BG,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: STROKE,
    paddingHorizontal: 16,
    paddingVertical: 10,
    color: ON_SURFACE,
    fontSize: 14,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: LIME,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
