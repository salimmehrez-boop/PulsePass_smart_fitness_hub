import type { FastifyInstance, FastifyReply } from 'fastify';
import { z } from 'zod';
import { PassError } from '../services/pass.js';

function handlePassError(error: unknown, reply: FastifyReply): never {
  if (error instanceof PassError) {
    const statusMap = {
      NOT_FOUND: 404,
      FORBIDDEN: 403,
      INVALID: 400,
      EXPIRED: 400,
      ALREADY_CHECKED_IN: 200,
    } as const;
    reply.status(statusMap[error.code]).send({ error: error.message, code: error.code });
    throw error;
  }
  throw error;
}

const checkInSchema = z.object({ qrPayload: z.string().min(1) });

export async function passRoutes(app: FastifyInstance) {
  const auth = { preHandler: [app.authenticate] };

  // GET /events/:eventId/my-pass  — holder gets their pass
  app.get('/:eventId/my-pass', auth, async (req, reply) => {
    const { eventId } = req.params as { eventId: string };
    const userId = (req.user as { sub: string }).sub;
    try {
      return await app.passService.generatePass(userId, eventId);
    } catch (e) {
      return handlePassError(e, reply);
    }
  });

  // GET /events/:eventId/my-pass/apple-wallet — Apple Wallet pass descriptor
  app.get('/:eventId/my-pass/apple-wallet', auth, async (req, reply) => {
    const { eventId } = req.params as { eventId: string };
    const userId = (req.user as { sub: string }).sub;
    try {
      const pass = await app.passService.generatePass(userId, eventId);
      const holderName = [pass.holder.firstName, pass.holder.lastName].filter(Boolean).join(' ') || pass.holder.email;
      const passJson = {
        formatVersion: 1,
        passTypeIdentifier: 'pass.ma.pulsepass.event',
        serialNumber: pass.registration.id,
        teamIdentifier: process.env.APPLE_TEAM_ID ?? 'XXXXXXXXXX',
        organizationName: 'PulsePass',
        description: pass.event.title,
        foregroundColor: 'rgb(26, 36, 0)',
        backgroundColor: 'rgb(3, 20, 39)',
        labelColor: 'rgb(195, 244, 0)',
        eventTicket: {
          primaryFields: [{ key: 'event', label: 'ÉVÉNEMENT', value: pass.event.title }],
          secondaryFields: [
            { key: 'date', label: 'DATE', value: new Date(pass.event.startAt).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) },
            { key: 'holder', label: 'PARTICIPANT', value: holderName },
          ],
          auxiliaryFields: [
            ...(pass.registration.bibNumber ? [{ key: 'bib', label: 'DOSSARD', value: `#${pass.registration.bibNumber}` }] : []),
            ...(pass.registration.waveGroup ? [{ key: 'wave', label: 'VAGUE', value: pass.registration.waveGroup }] : []),
            { key: 'location', label: 'LIEU', value: pass.event.address },
          ],
          barcode: { message: pass.qrPayload, format: 'PKBarcodeFormatQR', messageEncoding: 'iso-8859-1' },
        },
      };
      return reply.send({ passJson, expiresAt: pass.expiresAt, _note: 'Signing with Apple P12 certificate required for production .pkpass generation' });
    } catch (e) {
      return handlePassError(e, reply);
    }
  });

  // GET /events/:eventId/my-pass/google-wallet — Google Wallet save URL
  app.get('/:eventId/my-pass/google-wallet', auth, async (req, reply) => {
    const { eventId } = req.params as { eventId: string };
    const userId = (req.user as { sub: string }).sub;
    try {
      const pass = await app.passService.generatePass(userId, eventId);
      const holderName = [pass.holder.firstName, pass.holder.lastName].filter(Boolean).join(' ') || pass.holder.email;
      const issuerId = process.env.GOOGLE_WALLET_ISSUER_ID ?? '3388000000000000000';
      const classId = `${issuerId}.pulsepass_event`;
      const objectId = `${issuerId}.${pass.registration.id}`;
      const genericObject = {
        id: objectId,
        classId,
        genericType: 'GENERIC_TYPE_UNSPECIFIED',
        hexBackgroundColor: '#031427',
        logo: { sourceUri: { uri: 'https://pulsepass.ma/logo.png' }, contentDescription: { defaultValue: { language: 'fr-FR', value: 'PulsePass' } } },
        cardTitle: { defaultValue: { language: 'fr-FR', value: 'PulsePass' } },
        subheader: { defaultValue: { language: 'fr-FR', value: 'BILLET ÉVÉNEMENT' } },
        header: { defaultValue: { language: 'fr-FR', value: pass.event.title } },
        textModulesData: [
          { id: 'holder', header: 'PARTICIPANT', body: holderName },
          { id: 'date', header: 'DATE', body: new Date(pass.event.startAt).toLocaleDateString('fr-FR') },
          { id: 'location', header: 'LIEU', body: pass.event.address },
          ...(pass.registration.bibNumber ? [{ id: 'bib', header: 'DOSSARD', body: `#${pass.registration.bibNumber}` }] : []),
        ],
        barcode: { type: 'QR_CODE', value: pass.qrPayload },
        state: pass.registration.checkedInAt ? 'EXPIRED' : 'ACTIVE',
      };
      return reply.send({
        genericObject,
        expiresAt: pass.expiresAt,
        _note: 'Sign genericObject as JWT with Google Service Account to produce save URL: https://pay.google.com/gp/v/save/{jwt}',
      });
    } catch (e) {
      return handlePassError(e, reply);
    }
  });

  // POST /events/:eventId/check-in  — partner/admin scans QR
  app.post('/:eventId/check-in', auth, async (req, reply) => {
    const { eventId } = req.params as { eventId: string };
    const { qrPayload } = checkInSchema.parse(req.body);
    const user = req.user as { sub: string; role: string };

    // Organizer-or-admin guard: check that caller is organizer of this event or admin
    if (user.role !== 'ADMIN') {
      const event = await app.prisma.event.findUnique({
        where: { id: eventId },
        select: { organizerId: true },
      });
      if (!event) return reply.status(404).send({ error: 'Événement introuvable.' });
      if (event.organizerId !== user.sub) {
        return reply.status(403).send({ error: 'Accès refusé.' });
      }
    }

    try {
      return await app.passService.checkIn(qrPayload, user.sub, eventId);
    } catch (e) {
      return handlePassError(e, reply);
    }
  });
}
