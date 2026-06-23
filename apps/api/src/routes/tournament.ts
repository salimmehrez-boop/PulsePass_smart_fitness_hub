import type { FastifyInstance, FastifyReply } from 'fastify';
import { z } from 'zod';
import { getAuthUser } from '../lib/auth.js';
import { TournamentError } from '../services/tournament.js';

function handleTournamentError(error: unknown, reply: FastifyReply): never {
  if (error instanceof TournamentError) {
    const statusCode =
      error.code === 'NOT_FOUND'
        ? 404
        : error.code === 'FORBIDDEN'
          ? 403
          : error.code === 'CONFLICT'
            ? 409
            : 400;
    reply.status(statusCode).send({ error: error.message });
  } else {
    throw error;
  }
  throw error;
}

const sportSchema = z.enum([
  'PADEL',
  'TENNIS',
  'BADMINTON',
  'SQUASH',
  'TABLE_TENNIS',
  'FOOTBALL',
  'BASKETBALL',
  'VOLLEYBALL',
]);

const createTournamentSchema = z.object({
  name: z.string().min(3).max(120),
  description: z.string().max(5000).optional(),
  sport: sportSchema,
  format: z.enum(['ROUND_ROBIN', 'SINGLE_ELIMINATION', 'GROUPS_THEN_FINAL']),
  maxParticipants: z.number().int().min(4).max(128),
  registrationDeadline: z.string().datetime(),
  startAt: z.string().datetime(),
  endAt: z.string().datetime(),
  address: z.string().max(255).optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  price: z.number().int().min(0).optional(),
});

const recordScoreSchema = z.object({
  homeScore: z.number().int().min(0),
  awayScore: z.number().int().min(0),
});

const resolveDisputeSchema = z.object({
  finalHomeScore: z.number().int().min(0),
  finalAwayScore: z.number().int().min(0),
});

const listTournamentsSchema = z.object({
  sport: sportSchema.optional(),
  status: z.enum(['DRAFT', 'OPEN', 'ONGOING', 'COMPLETED', 'CANCELLED']).optional(),
  search: z.string().max(100).optional(),
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(50).optional(),
});

export async function tournamentRoutes(app: FastifyInstance) {
  const authGuard = [app.authenticate];

  // POST /tournaments — create
  app.post('/', { preHandler: authGuard }, async (request, reply) => {
    const authUser = getAuthUser(request);
    const result = createTournamentSchema.safeParse(request.body);
    if (!result.success) {
      return reply.status(400).send({ error: result.error.flatten() });
    }

    try {
      const tournament = await app.tournamentService.createTournament(authUser.sub, {
        ...result.data,
        registrationDeadline: new Date(result.data.registrationDeadline),
        startAt: new Date(result.data.startAt),
        endAt: new Date(result.data.endAt),
      });
      return reply.status(201).send(tournament);
    } catch (error) {
      return handleTournamentError(error, reply);
    }
  });

  // GET /tournaments — list
  app.get('/', async (request, reply) => {
    const result = listTournamentsSchema.safeParse(request.query);
    if (!result.success) {
      return reply.status(400).send({ error: result.error.flatten() });
    }

    try {
      const tournaments = await app.tournamentService.listTournaments(result.data);
      return reply.send(tournaments);
    } catch (error) {
      return handleTournamentError(error, reply);
    }
  });

  // GET /tournaments/:id — detail
  app.get('/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    try {
      const tournament = await app.tournamentService.getTournament(id);
      return reply.send(tournament);
    } catch (error) {
      return handleTournamentError(error, reply);
    }
  });

  // POST /tournaments/:id/publish — publish/generate bracket
  app.post('/:id/publish', { preHandler: authGuard }, async (request, reply) => {
    const authUser = getAuthUser(request);
    const { id } = request.params as { id: string };
    try {
      const tournament = await app.tournamentService.publishTournament(authUser.sub, id);
      return reply.send(tournament);
    } catch (error) {
      return handleTournamentError(error, reply);
    }
  });

  // POST /tournaments/:id/join — join
  app.post('/:id/join', { preHandler: authGuard }, async (request, reply) => {
    const authUser = getAuthUser(request);
    const { id } = request.params as { id: string };
    try {
      const participant = await app.tournamentService.joinTournament(authUser.sub, id);
      return reply.status(201).send(participant);
    } catch (error) {
      return handleTournamentError(error, reply);
    }
  });

  // DELETE /tournaments/:id/join — withdraw
  app.delete('/:id/join', { preHandler: authGuard }, async (request, reply) => {
    const authUser = getAuthUser(request);
    const { id } = request.params as { id: string };
    try {
      await app.tournamentService.withdrawTournament(authUser.sub, id);
      return reply.status(204).send();
    } catch (error) {
      return handleTournamentError(error, reply);
    }
  });

  // POST /tournaments/:id/matches/:matchId/score — record score
  app.post('/:id/matches/:matchId/score', { preHandler: authGuard }, async (request, reply) => {
    const authUser = getAuthUser(request);
    const { id, matchId } = request.params as { id: string; matchId: string };
    const result = recordScoreSchema.safeParse(request.body);
    if (!result.success) {
      return reply.status(400).send({ error: result.error.flatten() });
    }

    try {
      const match = await app.tournamentService.recordScore(authUser.sub, id, matchId, result.data);
      return reply.send(match);
    } catch (error) {
      return handleTournamentError(error, reply);
    }
  });

  // POST /tournaments/:id/matches/:matchId/resolve — resolve dispute
  app.post('/:id/matches/:matchId/resolve', { preHandler: authGuard }, async (request, reply) => {
    const authUser = getAuthUser(request);
    const { id, matchId } = request.params as { id: string; matchId: string };
    const result = resolveDisputeSchema.safeParse(request.body);
    if (!result.success) {
      return reply.status(400).send({ error: result.error.flatten() });
    }

    try {
      const match = await app.tournamentService.resolveDispute(
        authUser.sub,
        id,
        matchId,
        result.data.finalHomeScore,
        result.data.finalAwayScore
      );
      return reply.send(match);
    } catch (error) {
      return handleTournamentError(error, reply);
    }
  });

  // GET /tournaments/:id/bracket — bracket
  app.get('/:id/bracket', async (request, reply) => {
    const { id } = request.params as { id: string };
    try {
      const bracket = await app.tournamentService.getBracket(id);
      return reply.send(bracket);
    } catch (error) {
      return handleTournamentError(error, reply);
    }
  });
}
