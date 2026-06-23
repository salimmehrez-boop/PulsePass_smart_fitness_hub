import type { FastifyInstance } from 'fastify';
import crypto from 'crypto';

const qrSecret = process.env.QR_SECRET ?? '';

export async function generatePass(app: FastifyInstance, accessToken: string, bookingId: string) {
  const response = await app.inject({
    method: 'GET',
    url: `/bookings/${bookingId}/pass`,
    headers: { authorization: `Bearer ${accessToken}` },
  });

  if (response.statusCode !== 200) {
    throw new Error(`generatePass failed: ${response.statusCode} ${response.body}`);
  }

  return response.json() as { payload: string; signature: string; expiresAt: string };
}

export function signQrPayload(payload: string): string {
  return crypto.createHmac('sha256', qrSecret).update(payload).digest('hex');
}
