import fp from 'fastify-plugin';
import type { FastifyInstance } from 'fastify';
import { createCmiService, type CmiService } from '../services/cmi.js';

declare module 'fastify' {
  interface FastifyInstance {
    cmiService: CmiService;
  }
}

async function cmiPluginFn(app: FastifyInstance) {
  const merchantId = process.env.CMI_MERCHANT_ID ?? 'TEST_MERCHANT';
  const storeKey = process.env.CMI_STORE_KEY ?? 'TEST_STORE_KEY';
  const baseUrl = process.env.CMI_BASE_URL ?? 'http://localhost:3000';
  const gatewayUrl = process.env.CMI_GATEWAY_URL ?? 'https://payment.cmi.co.ma/fim/est3Dgate';

  app.decorate('cmiService', createCmiService({ merchantId, storeKey, baseUrl, gatewayUrl }));
}

export const cmiPlugin = fp(cmiPluginFn, { name: 'cmiPlugin' });
