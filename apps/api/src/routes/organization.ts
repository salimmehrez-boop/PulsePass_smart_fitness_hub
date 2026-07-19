import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { getAuthUser } from '../lib/auth.js';
import { OrganizationError } from '../services/organization.js';

const createSchema = z.object({
  name: z.string().min(2),
  slug: z
    .string()
    .min(2)
    .regex(/^[a-z0-9-]+$/),
  logoUrl: z.string().url().optional(),
  primaryColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .optional(),
  allowedEmailDomains: z.array(z.string().min(3)).optional(),
});
const inviteSchema = z.object({
  email: z.string().email(),
  role: z.enum(['EMPLOYEE', 'ADMIN']).default('EMPLOYEE'),
});
const memberSchema = z.object({
  role: z.enum(['EMPLOYEE', 'ADMIN']).optional(),
  status: z.enum(['INVITED', 'ACTIVE', 'SUSPENDED', 'TERMINATED']).optional(),
  eligibleUntil: z.coerce.date().nullable().optional(),
});
const walletFundingSchema = z.object({ amount: z.number().int().positive() });
const policySchema = z.object({
  status: z.enum(['PILOT', 'ACTIVE', 'SUSPENDED', 'TERMINATED']).optional(),
  logoUrl: z.string().url().nullable().optional(),
  primaryColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .nullable()
    .optional(),
  allowedEmailDomains: z.array(z.string().min(3)).optional(),
  employerContribution: z.number().int().min(0).optional(),
  employeeContribution: z.number().int().min(0).optional(),
  monthlyWalletCap: z.number().int().min(0).optional(),
  setupFeeMad: z.number().int().min(0).optional(),
  minimumMonthlyFeeMad: z.number().int().min(0).optional(),
  activeEmployeeFeeMad: z.number().int().min(0).optional(),
  subscriptionStartsAt: z.coerce.date().nullable().optional(),
  subscriptionEndsAt: z.coerce.date().nullable().optional(),
});

export async function organizationRoutes(app: FastifyInstance) {
  const auth = [app.authenticate];
  const admin = [app.authenticate, app.authorize(['ADMIN'])];

  app.get('/', { preHandler: admin }, async (_request, reply) => {
    return reply.send(await app.organizationService.listAll());
  });

  app.post('/', { preHandler: admin }, async (request, reply) => {
    const parsed = createSchema.safeParse(request.body);
    if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() });
    const organization = await app.organizationService.create(parsed.data);
    const user = getAuthUser(request);
    await app.prisma.organizationMember.create({
      data: { organizationId: organization.id, userId: user.sub, role: 'ADMIN', status: 'ACTIVE' },
    });
    return reply.status(201).send(organization);
  });

  app.get('/me', { preHandler: auth }, async (request, reply) => {
    const user = getAuthUser(request);
    const memberships = await app.organizationService.listForUser(user.sub);
    return reply.send(memberships);
  });

  app.post('/:id/invitations', { preHandler: auth }, async (request, reply) => {
    const parsed = inviteSchema.safeParse(request.body);
    if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() });
    try {
      const user = getAuthUser(request);
      const { id } = request.params as { id: string };
      return reply
        .status(201)
        .send(await app.organizationService.invite(user.sub, id, parsed.data));
    } catch (error) {
      if (error instanceof OrganizationError)
        return reply.status(403).send({ error: error.message });
      throw error;
    }
  });

  app.get('/:id/members', { preHandler: auth }, async (request, reply) => {
    try {
      const user = getAuthUser(request);
      const { id } = request.params as { id: string };
      return reply.send(await app.organizationService.listMembers(user.sub, id));
    } catch (error) {
      if (error instanceof OrganizationError)
        return reply.status(403).send({ error: error.message });
      throw error;
    }
  });

  app.get('/:id/dashboard', { preHandler: auth }, async (request, reply) => {
    try {
      const user = getAuthUser(request);
      const { id } = request.params as { id: string };
      return reply.send(await app.organizationService.getDashboard(user.sub, id));
    } catch (error) {
      if (error instanceof OrganizationError)
        return reply.status(403).send({ error: error.message });
      throw error;
    }
  });

  app.patch('/:id/members/:memberId', { preHandler: auth }, async (request, reply) => {
    const parsed = memberSchema.safeParse(request.body);
    if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() });
    try {
      const user = getAuthUser(request);
      const { id, memberId } = request.params as { id: string; memberId: string };
      return reply.send(
        await app.organizationService.updateMember(user.sub, id, memberId, parsed.data)
      );
    } catch (error) {
      if (error instanceof OrganizationError)
        return reply.status(403).send({ error: error.message });
      throw error;
    }
  });

  app.post('/:id/members/:memberId/wallet', { preHandler: auth }, async (request, reply) => {
    const parsed = walletFundingSchema.safeParse(request.body);
    if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() });
    try {
      const user = getAuthUser(request);
      const { id, memberId } = request.params as { id: string; memberId: string };
      return reply.send(
        await app.organizationService.fundMemberWallet(user.sub, id, memberId, parsed.data.amount)
      );
    } catch (error) {
      if (error instanceof OrganizationError)
        return reply.status(403).send({ error: error.message });
      throw error;
    }
  });

  app.patch('/:id/policy', { preHandler: auth }, async (request, reply) => {
    const parsed = policySchema.safeParse(request.body);
    if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() });
    try {
      const user = getAuthUser(request);
      const { id } = request.params as { id: string };
      return reply.send(
        await app.organizationService.updatePolicy(user.sub, id, parsed.data, user.role === 'ADMIN')
      );
    } catch (error) {
      if (error instanceof OrganizationError)
        return reply.status(403).send({ error: error.message });
      throw error;
    }
  });
}
