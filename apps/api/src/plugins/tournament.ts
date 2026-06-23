import fp from 'fastify-plugin';
import type { FastifyInstance } from 'fastify';
import { createTournamentService, type TournamentService } from '../services/tournament.js';

declare module 'fastify' {
  interface FastifyInstance {
    tournamentService: TournamentService;
  }
}

async function tournamentPluginFn(app: FastifyInstance) {
  app.decorate('tournamentService', createTournamentService(app.prisma));
}

export const tournamentPlugin = fp(tournamentPluginFn, {
  name: 'tournamentPlugin',
  dependencies: ['prismaPlugin'],
});
