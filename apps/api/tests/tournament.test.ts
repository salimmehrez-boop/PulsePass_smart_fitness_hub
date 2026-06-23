import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { buildApp } from '../src/app.js';
import type { FastifyInstance } from 'fastify';
import bcrypt from 'bcryptjs';

function uniqueEmail(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2)}@pulsepass.app`;
}

async function createUserWithRole(
  app: FastifyInstance,
  email: string,
  role: 'USER' | 'PARTNER' | 'ADMIN' = 'USER',
  password = 'Password123'
) {
  const hashedPassword = await bcrypt.hash(password, 10);
  return app.prisma.user.create({ data: { email, password: hashedPassword, role } });
}

async function loginUser(app: FastifyInstance, email: string, password = 'Password123') {
  const response = await app.inject({
    method: 'POST',
    url: '/auth/login',
    payload: { email, password },
  });
  expect(response.statusCode).toBe(200);
  return response.json() as { accessToken: string };
}

function futureDate(daysFromNow: number) {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  return d.toISOString();
}

const BASE_TOURNAMENT = {
  name: 'Test Tournament',
  description: 'Tournoi de test.',
  sport: 'PADEL',
  format: 'ROUND_ROBIN',
  maxParticipants: 8,
  registrationDeadline: futureDate(3),
  startAt: futureDate(5),
  endAt: futureDate(6),
  address: 'Lyon, France',
  latitude: 45.764,
  longitude: 4.8357,
  price: 1000,
};

describe('Tournaments — Sprint 7', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildApp();
  });
  afterAll(async () => {
    await app.close();
  });

  async function setupUser(role: 'USER' | 'PARTNER' | 'ADMIN' = 'USER') {
    const email = uniqueEmail(`tournament-${role.toLowerCase()}`);
    const user = await createUserWithRole(app, email, role);
    const { accessToken } = await loginUser(app, email);
    return { user, token: accessToken };
  }

  async function createTournament(token: string, overrides: Record<string, unknown> = {}) {
    const res = await app.inject({
      method: 'POST',
      url: '/tournaments',
      headers: { authorization: `Bearer ${token}` },
      payload: { ...BASE_TOURNAMENT, ...overrides },
    });
    expect(res.statusCode).toBe(201);
    return res.json() as { id: string; status: string; creatorId: string };
  }

  async function joinTournament(token: string, tournamentId: string) {
    const res = await app.inject({
      method: 'POST',
      url: `/tournaments/${tournamentId}/join`,
      headers: { authorization: `Bearer ${token}` },
    });
    expect(res.statusCode).toBe(201);
  }

  it('creates a tournament as authenticated user', async () => {
    const { token } = await setupUser();
    const tournament = await createTournament(token);
    expect(tournament.status).toBe('DRAFT');
    expect(tournament.creatorId).toBeDefined();
  });

  it('rejects tournament creation without auth', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/tournaments',
      payload: BASE_TOURNAMENT,
    });
    expect(res.statusCode).toBe(401);
  });

  it('rejects invalid maxParticipants', async () => {
    const { token } = await setupUser();
    const res = await app.inject({
      method: 'POST',
      url: '/tournaments',
      headers: { authorization: `Bearer ${token}` },
      payload: { ...BASE_TOURNAMENT, maxParticipants: 2 },
    });
    expect(res.statusCode).toBe(400);
  });

  it('ROUND_ROBIN at 4 players generates 6 matches', async () => {
    const { token: creatorToken, user: creator } = await setupUser();
    const { token: u2, user: user2 } = await setupUser();
    const { token: u3, user: user3 } = await setupUser();
    const { token: u4, user: user4 } = await setupUser();

    const tournament = await createTournament(creatorToken, { format: 'ROUND_ROBIN' });
    await joinTournament(creatorToken, tournament.id);
    await joinTournament(u2, tournament.id);
    await joinTournament(u3, tournament.id);
    await joinTournament(u4, tournament.id);

    const publish = await app.inject({
      method: 'POST',
      url: `/tournaments/${tournament.id}/publish`,
      headers: { authorization: `Bearer ${creatorToken}` },
    });
    expect(publish.statusCode).toBe(200);
    const published = publish.json() as { status: string; matches: unknown[] };
    expect(published.status).toBe('OPEN');
    expect(published.matches.length).toBe(6);
  });

  it('SINGLE_ELIMINATION at 5 players handles byes correctly', async () => {
    const { token: creatorToken } = await setupUser();
    const users: string[] = [];
    for (let i = 0; i < 4; i++) {
      const { token } = await setupUser();
      users.push(token);
    }

    const tournament = await createTournament(creatorToken, { format: 'SINGLE_ELIMINATION' });
    await joinTournament(creatorToken, tournament.id);
    for (const token of users) {
      await joinTournament(token, tournament.id);
    }

    const publish = await app.inject({
      method: 'POST',
      url: `/tournaments/${tournament.id}/publish`,
      headers: { authorization: `Bearer ${creatorToken}` },
    });
    expect(publish.statusCode).toBe(200);

    const bracket = await app.inject({
      method: 'GET',
      url: `/tournaments/${tournament.id}/bracket`,
    });
    expect(bracket.statusCode).toBe(200);
    const bracketBody = bracket.json() as {
      rounds: {
        matches: {
          homeParticipant: { seed: number } | null;
          awayParticipant: { seed: number } | null;
        }[];
      }[];
    };

    // With 5 players in an 8-slot bracket, there are 3 byes (8-5).
    // Round 1 should have 4 matches total; 2 real matches + 2 bye-advances.
    // With 5 players we need an 8-slot bracket -> 7 matches total, 3 of which are first-round byes.
    const allMatches = bracketBody.rounds.flatMap(r => r.matches);
    expect(allMatches.length).toBe(7);

    const round1 = bracketBody.rounds.find(r => r.round === 1);
    expect(round1).toBeDefined();
    expect(round1!.matches.length).toBe(4);

    const byeMatches = round1!.matches.filter(
      m => m.homeParticipant === null || m.awayParticipant === null
    );
    expect(byeMatches.length).toBe(3);

    const realMatches = round1!.matches.filter(
      m => m.homeParticipant !== null && m.awayParticipant !== null
    );
    expect(realMatches.length).toBe(1);
  });

  it('double score validation: ranking only updates after both players confirm', async () => {
    const { token: creatorToken } = await setupUser();
    const { token: u2 } = await setupUser();
    const { token: u3 } = await setupUser();
    const { token: u4 } = await setupUser();

    const tournament = await createTournament(creatorToken, { format: 'ROUND_ROBIN' });
    await joinTournament(creatorToken, tournament.id);
    await joinTournament(u2, tournament.id);
    await joinTournament(u3, tournament.id);
    await joinTournament(u4, tournament.id);

    await app.inject({
      method: 'POST',
      url: `/tournaments/${tournament.id}/publish`,
      headers: { authorization: `Bearer ${creatorToken}` },
    });

    const detail = await app.inject({ method: 'GET', url: `/tournaments/${tournament.id}` });
    const match = (
      detail.json() as {
        matches: {
          id: string;
          homeParticipant: { userId: string };
          awayParticipant: { userId: string };
        }[];
      }
    ).matches[0];

    // Determine home/away tokens
    const homeToken =
      match.homeParticipant.userId ===
      (await app.prisma.user.findFirst({
        where: { email: { contains: 'tournament-user' } },
        orderBy: { createdAt: 'asc' },
      }))!.id
        ? creatorToken
        : u2;
    // Simpler: just send as the actual users via their tokens. We need to identify them.
    // We'll use the creatorToken as one player and another as second player by re-querying.
    const participants = await app.prisma.tournamentParticipant.findMany({
      where: { tournamentId: tournament.id },
      include: { user: true },
      orderBy: { createdAt: 'asc' },
    });
    const p1 = participants[0];
    const p2 = participants[1];

    // Find tokens for p1 and p2 by re-logging in
    async function tokenFor(userId: string) {
      const user = await app.prisma.user.findUnique({ where: { id: userId } });
      const res = await app.inject({
        method: 'POST',
        url: '/auth/login',
        payload: { email: user!.email, password: 'Password123' },
      });
      return (res.json() as { accessToken: string }).accessToken;
    }
    const t1 = await tokenFor(p1.userId);
    const t2 = await tokenFor(p2.userId);

    const p1Match = (await app.prisma.tournamentMatch.findFirst({
      where: {
        tournamentId: tournament.id,
        OR: [{ homeParticipantId: p1.id }, { awayParticipantId: p1.id }],
      },
      include: { homeParticipant: true, awayParticipant: true },
    }))!;

    const p1IsHome = p1Match.homeParticipantId === p1.id;
    const opponent = p1IsHome ? p1Match.awayParticipant! : p1Match.homeParticipant!;
    const opponentToken = await tokenFor(opponent.userId);

    // First score entry
    const first = await app.inject({
      method: 'POST',
      url: `/tournaments/${tournament.id}/matches/${p1Match.id}/score`,
      headers: { authorization: `Bearer ${t1}` },
      payload: { homeScore: 6, awayScore: 4 },
    });
    expect(first.statusCode).toBe(200);
    const firstMatch = first.json() as {
      status: string;
      homeScore: number | null;
      awayScore: number | null;
    };
    expect(firstMatch.status).toBe('SCHEDULED');
    expect(firstMatch.homeScore).toBeNull();
    expect(firstMatch.awayScore).toBeNull();

    // Ranking should not show a winner yet
    const detailBefore = await app.inject({ method: 'GET', url: `/tournaments/${tournament.id}` });
    const rankingBefore = (
      detailBefore.json() as { ranking: { userId: string; stats: { wins: number } }[] }
    ).ranking;
    expect(rankingBefore.every(r => r.stats.wins === 0)).toBe(true);

    // Opposing score entry (same score from other perspective)
    const secondPayload = p1IsHome
      ? { homeScore: 4, awayScore: 6 }
      : { homeScore: 6, awayScore: 4 };
    const second = await app.inject({
      method: 'POST',
      url: `/tournaments/${tournament.id}/matches/${p1Match.id}/score`,
      headers: { authorization: `Bearer ${opponentToken}` },
      payload: secondPayload,
    });
    expect(second.statusCode).toBe(200);
    const secondMatch = second.json() as { status: string; homeScore: number; awayScore: number };
    expect(secondMatch.status).toBe('COMPLETED');
    expect(secondMatch.homeScore).toBe(6);
    expect(secondMatch.awayScore).toBe(4);

    // Ranking now reflects the win
    const detailAfter = await app.inject({ method: 'GET', url: `/tournaments/${tournament.id}` });
    const rankingAfter = (
      detailAfter.json() as {
        ranking: { userId: string; stats: { wins: number; points: number } }[];
      }
    ).ranking;
    const winner = rankingAfter.find(r => r.userId === p1.userId);
    expect(winner).toBeDefined();
    expect(winner!.stats.wins).toBe(1);
    expect(winner!.stats.points).toBe(3);
  });

  it('disputed score + organizer resolves', async () => {
    const { token: creatorToken } = await setupUser();
    const { token: u2 } = await setupUser();

    const tournament = await createTournament(creatorToken, {
      format: 'ROUND_ROBIN',
      maxParticipants: 4,
    });
    await joinTournament(creatorToken, tournament.id);
    await joinTournament(u2, tournament.id);
    // Need at least 2 participants for ROUND_ROBIN publish; ok.
    await app.inject({
      method: 'POST',
      url: `/tournaments/${tournament.id}/publish`,
      headers: { authorization: `Bearer ${creatorToken}` },
    });

    const match = await app.prisma.tournamentMatch.findFirst({
      where: { tournamentId: tournament.id },
      include: { homeParticipant: true, awayParticipant: true },
    });
    expect(match).toBeTruthy();

    async function tokenFor(userId: string) {
      const user = await app.prisma.user.findUnique({ where: { id: userId } });
      const res = await app.inject({
        method: 'POST',
        url: '/auth/login',
        payload: { email: user!.email, password: 'Password123' },
      });
      return (res.json() as { accessToken: string }).accessToken;
    }
    const t1 = await tokenFor(match!.homeParticipant!.userId);
    const t2 = await tokenFor(match!.awayParticipant!.userId);

    await app.inject({
      method: 'POST',
      url: `/tournaments/${tournament.id}/matches/${match!.id}/score`,
      headers: { authorization: `Bearer ${t1}` },
      payload: { homeScore: 6, awayScore: 4 },
    });

    const dispute = await app.inject({
      method: 'POST',
      url: `/tournaments/${tournament.id}/matches/${match!.id}/score`,
      headers: { authorization: `Bearer ${t2}` },
      payload: { homeScore: 5, awayScore: 6 },
    });
    expect(dispute.statusCode).toBe(200);
    expect((dispute.json() as { status: string }).status).toBe('DISPUTED');

    // Non-organizer cannot resolve
    const forbidden = await app.inject({
      method: 'POST',
      url: `/tournaments/${tournament.id}/matches/${match!.id}/resolve`,
      headers: { authorization: `Bearer ${t2}` },
      payload: { finalHomeScore: 6, finalAwayScore: 4 },
    });
    expect(forbidden.statusCode).toBe(403);

    const resolve = await app.inject({
      method: 'POST',
      url: `/tournaments/${tournament.id}/matches/${match!.id}/resolve`,
      headers: { authorization: `Bearer ${creatorToken}` },
      payload: { finalHomeScore: 7, finalAwayScore: 5 },
    });
    expect(resolve.statusCode).toBe(200);
    const resolved = resolve.json() as { status: string; homeScore: number; awayScore: number };
    expect(resolved.status).toBe('COMPLETED');
    expect(resolved.homeScore).toBe(7);
    expect(resolved.awayScore).toBe(5);
  });

  it('join and withdraw from tournament', async () => {
    const { token: creatorToken } = await setupUser();
    const { token: uToken } = await setupUser();

    const tournament = await createTournament(creatorToken);
    const join = await app.inject({
      method: 'POST',
      url: `/tournaments/${tournament.id}/join`,
      headers: { authorization: `Bearer ${uToken}` },
    });
    expect(join.statusCode).toBe(201);

    const withdraw = await app.inject({
      method: 'DELETE',
      url: `/tournaments/${tournament.id}/join`,
      headers: { authorization: `Bearer ${uToken}` },
    });
    expect(withdraw.statusCode).toBe(204);

    // Cannot withdraw twice
    const again = await app.inject({
      method: 'DELETE',
      url: `/tournaments/${tournament.id}/join`,
      headers: { authorization: `Bearer ${uToken}` },
    });
    expect(again.statusCode).toBe(409);
  });

  it('non-creator cannot publish tournament', async () => {
    const { token: creatorToken } = await setupUser();
    const { token: otherToken } = await setupUser();

    const tournament = await createTournament(creatorToken);

    const res = await app.inject({
      method: 'POST',
      url: `/tournaments/${tournament.id}/publish`,
      headers: { authorization: `Bearer ${otherToken}` },
    });
    expect(res.statusCode).toBe(403);
  });

  it('lists tournaments publicly', async () => {
    const res = await app.inject({ method: 'GET', url: '/tournaments' });
    expect(res.statusCode).toBe(200);
    const body = res.json() as { items: unknown[] };
    expect(body).toHaveProperty('items');
    expect(Array.isArray(body.items)).toBe(true);
  });
});
