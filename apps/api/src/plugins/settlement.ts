import fp from 'fastify-plugin';
import { createSettlementService, type SettlementService } from '../services/settlement.js';

declare module 'fastify' {
  interface FastifyInstance {
    settlementService: SettlementService;
  }
}

export default fp(async app => {
  app.decorate('settlementService', createSettlementService(app.prisma));
});
