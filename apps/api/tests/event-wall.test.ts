import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { buildApp } from '../src/app.js';
import type { FastifyInstance } from 'fastify';
import bcrypt from 'bcryptjs';

function uniqEmail(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2)}@pulsepass.app`;
}
function futureDate(days: number) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString();
}

const BASE_EVENT = {
  title: 'Wall Test Event',
  description: 'Test mur communautaire.',
  category: 'SOCIAL_LEISURE',
  level: 'BEGINNER',
  activityType: 'YOGA',
  address: 'Paris',
  latitude: 48.8566,
  longitude: 2.3522,
  capacity: 10,
  price: 0,
  startAt: futureDate(5),
  endAt: futureDate(6),
};

async function setupUser(app: FastifyInstance, role: 'USER' | 'PARTNER' = 'USER') {
  const email = uniqEmail(`wall-${role.toLowerCase()}`);
  const pw = await bcrypt.hash('Password123', 10);
  const user = await app.prisma.user.create({ data: { email, password: pw, role } });
  const res = await app.inject({
    method: 'POST',
    url: '/auth/login',
    payload: { email, password: 'Password123' },
  });
  return { user, token: (res.json() as { accessToken: string }).accessToken };
}

async function createAndPublishEvent(app: FastifyInstance, token: string) {
  const create = await app.inject({
    method: 'POST',
    url: '/events',
    headers: { authorization: `Bearer ${token}` },
    payload: BASE_EVENT,
  });
  expect(create.statusCode).toBe(201);
  const { id } = create.json() as { id: string };
  await app.inject({
    method: 'POST',
    url: `/events/${id}/publish`,
    headers: { authorization: `Bearer ${token}` },
  });
  return id;
}

async function register(app: FastifyInstance, token: string, eventId: string) {
  const res = await app.inject({
    method: 'POST',
    url: `/events/${eventId}/register`,
    headers: { authorization: `Bearer ${token}` },
    payload: {},
  });
  expect(res.statusCode).toBe(201);
}

describe('Community Wall — Sprint 6', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildApp();
  });
  afterAll(async () => {
    await app.close();
  });

  it('confirmed participant can post on the wall', async () => {
    const { token: pToken } = await setupUser(app, 'PARTNER');
    const { token: uToken } = await setupUser(app);
    const eventId = await createAndPublishEvent(app, pToken);
    await register(app, uToken, eventId);

    const res = await app.inject({
      method: 'POST',
      url: `/events/${eventId}/wall`,
      headers: { authorization: `Bearer ${uToken}` },
      payload: { content: "Hâte d'y être !" },
    });
    expect(res.statusCode).toBe(201);
    const post = res.json() as { id: string; content: string; likes: number };
    expect(post.content).toBe("Hâte d'y être !");
    expect(post.likes).toBe(0);
  });

  it('organizer can post without registration', async () => {
    const { token: pToken } = await setupUser(app, 'PARTNER');
    const eventId = await createAndPublishEvent(app, pToken);

    const res = await app.inject({
      method: 'POST',
      url: `/events/${eventId}/wall`,
      headers: { authorization: `Bearer ${pToken}` },
      payload: { content: 'Bienvenue sur notre événement !' },
    });
    expect(res.statusCode).toBe(201);
  });

  it('non-registered user gets 403 on POST', async () => {
    const { token: pToken } = await setupUser(app, 'PARTNER');
    const { token: uToken } = await setupUser(app);
    const eventId = await createAndPublishEvent(app, pToken);

    const res = await app.inject({
      method: 'POST',
      url: `/events/${eventId}/wall`,
      headers: { authorization: `Bearer ${uToken}` },
      payload: { content: 'Je veux poster' },
    });
    expect(res.statusCode).toBe(403);
  });

  it('non-registered user gets 403 on GET', async () => {
    const { token: pToken } = await setupUser(app, 'PARTNER');
    const { token: uToken } = await setupUser(app);
    const eventId = await createAndPublishEvent(app, pToken);

    const res = await app.inject({
      method: 'GET',
      url: `/events/${eventId}/wall`,
      headers: { authorization: `Bearer ${uToken}` },
    });
    expect(res.statusCode).toBe(403);
  });

  it('GET /wall returns posts with author and replies', async () => {
    const { token: pToken } = await setupUser(app, 'PARTNER');
    const { token: uToken } = await setupUser(app);
    const eventId = await createAndPublishEvent(app, pToken);
    await register(app, uToken, eventId);

    await app.inject({
      method: 'POST',
      url: `/events/${eventId}/wall`,
      headers: { authorization: `Bearer ${uToken}` },
      payload: { content: 'Post 1' },
    });
    await app.inject({
      method: 'POST',
      url: `/events/${eventId}/wall`,
      headers: { authorization: `Bearer ${pToken}` },
      payload: { content: 'Post organisateur' },
    });

    const res = await app.inject({
      method: 'GET',
      url: `/events/${eventId}/wall`,
      headers: { authorization: `Bearer ${uToken}` },
    });
    expect(res.statusCode).toBe(200);
    const { posts, nextCursor } = res.json() as { posts: unknown[]; nextCursor: string | null };
    expect(posts.length).toBeGreaterThanOrEqual(2);
    expect(nextCursor).toBeNull();
  });

  it('organizerOnly filter returns only organizer posts', async () => {
    const { token: pToken } = await setupUser(app, 'PARTNER');
    const { token: uToken } = await setupUser(app);
    const eventId = await createAndPublishEvent(app, pToken);
    await register(app, uToken, eventId);

    await app.inject({
      method: 'POST',
      url: `/events/${eventId}/wall`,
      headers: { authorization: `Bearer ${uToken}` },
      payload: { content: 'Participant' },
    });
    await app.inject({
      method: 'POST',
      url: `/events/${eventId}/wall`,
      headers: { authorization: `Bearer ${pToken}` },
      payload: { content: 'Organisateur' },
    });

    const res = await app.inject({
      method: 'GET',
      url: `/events/${eventId}/wall?organizerOnly=true`,
      headers: { authorization: `Bearer ${uToken}` },
    });
    expect(res.statusCode).toBe(200);
    const { posts } = res.json() as { posts: { content: string; author: { id: string } }[] };
    expect(posts.length).toBe(1);
    expect(posts[0].content).toBe('Organisateur');
  });

  it('sortBy=popular orders posts by likes', async () => {
    const { token: pToken } = await setupUser(app, 'PARTNER');
    const { token: uToken } = await setupUser(app);
    const { token: uToken2 } = await setupUser(app);
    const eventId = await createAndPublishEvent(app, pToken);
    await register(app, uToken, eventId);
    await register(app, uToken2, eventId);

    const postA = await app.inject({
      method: 'POST',
      url: `/events/${eventId}/wall`,
      headers: { authorization: `Bearer ${uToken}` },
      payload: { content: 'A' },
    });
    const postB = await app.inject({
      method: 'POST',
      url: `/events/${eventId}/wall`,
      headers: { authorization: `Bearer ${uToken}` },
      payload: { content: 'B' },
    });
    const { id: idA } = postA.json() as { id: string };
    const { id: idB } = postB.json() as { id: string };

    await app.inject({
      method: 'POST',
      url: `/events/${eventId}/wall/${idA}/like`,
      headers: { authorization: `Bearer ${uToken}` },
    });
    await app.inject({
      method: 'POST',
      url: `/events/${eventId}/wall/${idA}/like`,
      headers: { authorization: `Bearer ${uToken2}` },
    });
    await app.inject({
      method: 'POST',
      url: `/events/${eventId}/wall/${idB}/like`,
      headers: { authorization: `Bearer ${uToken}` },
    });

    const res = await app.inject({
      method: 'GET',
      url: `/events/${eventId}/wall?sortBy=popular`,
      headers: { authorization: `Bearer ${uToken}` },
    });
    expect(res.statusCode).toBe(200);
    const { posts } = res.json() as { posts: { content: string; likes: number }[] };
    expect(posts[0].content).toBe('A');
    expect(posts[0].likes).toBe(2);
    expect(posts[1].likes).toBe(1);
  });

  it('cursor pagination works (no overlap)', async () => {
    const { token: pToken } = await setupUser(app, 'PARTNER');
    const { token: uToken } = await setupUser(app);
    const eventId = await createAndPublishEvent(app, pToken);
    await register(app, uToken, eventId);

    for (let i = 0; i < 5; i++) {
      await app.inject({
        method: 'POST',
        url: `/events/${eventId}/wall`,
        headers: { authorization: `Bearer ${uToken}` },
        payload: { content: `Post ${i}` },
      });
    }

    const p1 = await app.inject({
      method: 'GET',
      url: `/events/${eventId}/wall?limit=3`,
      headers: { authorization: `Bearer ${uToken}` },
    });
    const { posts: page1, nextCursor } = p1.json() as {
      posts: { id: string }[];
      nextCursor: string;
    };
    expect(page1.length).toBe(3);
    expect(nextCursor).toBeTruthy();

    const p2 = await app.inject({
      method: 'GET',
      url: `/events/${eventId}/wall?limit=3&cursor=${nextCursor}`,
      headers: { authorization: `Bearer ${uToken}` },
    });
    const { posts: page2 } = p2.json() as { posts: { id: string }[]; nextCursor: string | null };
    expect(page2.length).toBeGreaterThanOrEqual(2);

    const ids1 = new Set(page1.map(p => p.id));
    for (const p of page2) expect(ids1.has(p.id)).toBe(false);
  });

  it('like increments counter', async () => {
    const { token: pToken } = await setupUser(app, 'PARTNER');
    const { token: uToken } = await setupUser(app);
    const { token: uToken2 } = await setupUser(app);
    const eventId = await createAndPublishEvent(app, pToken);
    await register(app, uToken, eventId);
    await register(app, uToken2, eventId);

    const create = await app.inject({
      method: 'POST',
      url: `/events/${eventId}/wall`,
      headers: { authorization: `Bearer ${uToken}` },
      payload: { content: 'Likez ça !' },
    });
    const { id: postId } = create.json() as { id: string };

    const like1 = await app.inject({
      method: 'POST',
      url: `/events/${eventId}/wall/${postId}/like`,
      headers: { authorization: `Bearer ${uToken}` },
    });
    expect(like1.statusCode).toBe(200);
    expect((like1.json() as { likes: number }).likes).toBe(1);

    const like2 = await app.inject({
      method: 'POST',
      url: `/events/${eventId}/wall/${postId}/like`,
      headers: { authorization: `Bearer ${uToken2}` },
    });
    expect((like2.json() as { likes: number }).likes).toBe(2);
  });

  it('participant can reply to a post', async () => {
    const { token: pToken } = await setupUser(app, 'PARTNER');
    const { token: uToken } = await setupUser(app);
    const eventId = await createAndPublishEvent(app, pToken);
    await register(app, uToken, eventId);

    const post = await app.inject({
      method: 'POST',
      url: `/events/${eventId}/wall`,
      headers: { authorization: `Bearer ${uToken}` },
      payload: { content: 'Question ?' },
    });
    const { id: postId } = post.json() as { id: string };

    const reply = await app.inject({
      method: 'POST',
      url: `/events/${eventId}/wall/${postId}/replies`,
      headers: { authorization: `Bearer ${pToken}` },
      payload: { content: "Réponse de l'orga !" },
    });
    expect(reply.statusCode).toBe(201);
    expect((reply.json() as { content: string }).content).toBe("Réponse de l'orga !");
  });

  it('author can delete their own post', async () => {
    const { token: pToken } = await setupUser(app, 'PARTNER');
    const { token: uToken } = await setupUser(app);
    const eventId = await createAndPublishEvent(app, pToken);
    await register(app, uToken, eventId);

    const post = await app.inject({
      method: 'POST',
      url: `/events/${eventId}/wall`,
      headers: { authorization: `Bearer ${uToken}` },
      payload: { content: 'À supprimer' },
    });
    const { id: postId } = post.json() as { id: string };

    const del = await app.inject({
      method: 'DELETE',
      url: `/events/${eventId}/wall/${postId}`,
      headers: { authorization: `Bearer ${uToken}` },
    });
    expect(del.statusCode).toBe(204);
  });

  it('organizer can delete any post on their event', async () => {
    const { token: pToken } = await setupUser(app, 'PARTNER');
    const { token: uToken } = await setupUser(app);
    const eventId = await createAndPublishEvent(app, pToken);
    await register(app, uToken, eventId);

    const post = await app.inject({
      method: 'POST',
      url: `/events/${eventId}/wall`,
      headers: { authorization: `Bearer ${uToken}` },
      payload: { content: 'Post user' },
    });
    const { id: postId } = post.json() as { id: string };

    const del = await app.inject({
      method: 'DELETE',
      url: `/events/${eventId}/wall/${postId}`,
      headers: { authorization: `Bearer ${pToken}` },
    });
    expect(del.statusCode).toBe(204);
  });

  it("cannot delete another user's post (403)", async () => {
    const { token: pToken } = await setupUser(app, 'PARTNER');
    const { token: u1Token } = await setupUser(app);
    const { token: u2Token } = await setupUser(app);
    const eventId = await createAndPublishEvent(app, pToken);
    await register(app, u1Token, eventId);
    await register(app, u2Token, eventId);

    const post = await app.inject({
      method: 'POST',
      url: `/events/${eventId}/wall`,
      headers: { authorization: `Bearer ${u1Token}` },
      payload: { content: 'Post user 1' },
    });
    const { id: postId } = post.json() as { id: string };

    const del = await app.inject({
      method: 'DELETE',
      url: `/events/${eventId}/wall/${postId}`,
      headers: { authorization: `Bearer ${u2Token}` },
    });
    expect(del.statusCode).toBe(403);
  });

  it('rejects posts containing forbidden words', async () => {
    const { token: pToken } = await setupUser(app, 'PARTNER');
    const { token: uToken } = await setupUser(app);
    const eventId = await createAndPublishEvent(app, pToken);
    await register(app, uToken, eventId);

    const res = await app.inject({
      method: 'POST',
      url: `/events/${eventId}/wall`,
      headers: { authorization: `Bearer ${uToken}` },
      payload: { content: 'Ceci est un spam interdit' },
    });
    expect(res.statusCode).toBe(403);
  });

  it('rate limits posts to 5 per hour', async () => {
    const { token: pToken } = await setupUser(app, 'PARTNER');
    const { token: uToken } = await setupUser(app);
    const eventId = await createAndPublishEvent(app, pToken);
    await register(app, uToken, eventId);

    for (let i = 0; i < 5; i++) {
      const res = await app.inject({
        method: 'POST',
        url: `/events/${eventId}/wall`,
        headers: { authorization: `Bearer ${uToken}` },
        payload: { content: `Post ${i}` },
      });
      expect(res.statusCode).toBe(201);
    }

    const limited = await app.inject({
      method: 'POST',
      url: `/events/${eventId}/wall`,
      headers: { authorization: `Bearer ${uToken}` },
      payload: { content: 'Trop de posts' },
    });
    expect(limited.statusCode).toBe(403);
  });

  it('returns leaderboard for confirmed participants', async () => {
    const { token: pToken } = await setupUser(app, 'PARTNER');
    const { user, token: uToken } = await setupUser(app);
    const eventId = await createAndPublishEvent(app, pToken);
    await register(app, uToken, eventId);

    const date = new Date().toISOString().slice(0, 10);
    await app.prisma.wearableDataPoint.create({
      data: { userId: user.id, provider: 'STRAVA', date, metric: 'DISTANCE_METERS', value: 5000 },
    });

    const res = await app.inject({
      method: 'GET',
      url: `/events/${eventId}/wall/leaderboard`,
      headers: { authorization: `Bearer ${uToken}` },
    });
    expect(res.statusCode).toBe(200);
    const { leaderboard } = res.json() as { leaderboard: { distanceKm: number }[] };
    expect(leaderboard.length).toBeGreaterThanOrEqual(1);
    expect(leaderboard[0].distanceKm).toBe(5);
  });

  it('requires auth for wall access', async () => {
    const { token: pToken } = await setupUser(app, 'PARTNER');
    const eventId = await createAndPublishEvent(app, pToken);
    const res = await app.inject({ method: 'GET', url: `/events/${eventId}/wall` });
    expect(res.statusCode).toBe(401);
  });

  it('archives wall posts and hides them from feed', async () => {
    const { token: pToken } = await setupUser(app, 'PARTNER');
    const { user, token: uToken } = await setupUser(app);
    const eventId = await createAndPublishEvent(app, pToken);
    await register(app, uToken, eventId);

    await app.inject({
      method: 'POST',
      url: `/events/${eventId}/wall`,
      headers: { authorization: `Bearer ${uToken}` },
      payload: { content: 'Avant archivage' },
    });

    await app.wallService.archiveEventWall(eventId);

    const res = await app.inject({
      method: 'GET',
      url: `/events/${eventId}/wall`,
      headers: { authorization: `Bearer ${uToken}` },
    });
    expect(res.statusCode).toBe(200);
    const { posts } = res.json() as { posts: unknown[] };
    expect(posts).toHaveLength(0);

    const archived = await app.prisma.eventWallPost.findMany({ where: { eventId } });
    expect(archived.length).toBe(1);
    expect(archived[0].archivedAt).not.toBeNull();
  });

  it('purges posts archived more than 30 days ago', async () => {
    const { token: pToken } = await setupUser(app, 'PARTNER');
    const { user, token: uToken } = await setupUser(app);
    const eventId = await createAndPublishEvent(app, pToken);
    await register(app, uToken, eventId);

    const post = await app.prisma.eventWallPost.create({
      data: {
        eventId,
        authorId: user.id,
        content: 'Vieux post',
        photoUrls: [],
        archivedAt: new Date(Date.now() - 31 * 24 * 60 * 60 * 1000),
      },
    });

    await app.wallService.purgeArchivedPosts();

    const found = await app.prisma.eventWallPost.findUnique({ where: { id: post.id } });
    expect(found).toBeNull();
  });
});
