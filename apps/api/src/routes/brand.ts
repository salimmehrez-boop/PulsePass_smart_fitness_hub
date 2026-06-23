import type { FastifyInstance, FastifyReply } from 'fastify';
import { z } from 'zod';
import { getAuthUser } from '../lib/auth.js';
import { BrandError, BrandForbiddenError } from '../services/brand.js';

const brandMemberRoleSchema = z.enum(['ADMIN', 'STAFF']);

const createBrandSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  logoUrl: z.string().url().optional(),
  website: z.string().url().optional(),
});

const updateBrandSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  description: z.string().max(500).optional(),
  logoUrl: z.string().url().optional(),
  website: z.string().url().optional(),
});

const addMemberSchema = z.object({
  email: z.string().email(),
  role: brandMemberRoleSchema,
});

const updateMemberRoleSchema = z.object({
  role: brandMemberRoleSchema,
});

function handleBrandError(error: unknown, reply: FastifyReply): never {
  if (error instanceof BrandForbiddenError) {
    reply.status(403).send({ error: error.message });
  } else if (error instanceof BrandError) {
    reply.status(400).send({ error: error.message });
  }
  throw error;
}

export async function brandRoutes(app: FastifyInstance) {
  const guard = [app.authenticate, app.authorize(['PARTNER', 'ADMIN'])];

  // List brands the authenticated user belongs to
  app.get('/', { preHandler: guard }, async (request, reply) => {
    const { sub } = getAuthUser(request);
    const brands = await app.brandService.listMine(sub);
    return reply.send(brands);
  });

  // Create a brand (creator becomes OWNER)
  app.post('/', { preHandler: guard }, async (request, reply) => {
    const { sub } = getAuthUser(request);
    const result = createBrandSchema.safeParse(request.body);
    if (!result.success) return reply.status(400).send({ error: result.error.flatten() });
    try {
      const brand = await app.brandService.create(sub, result.data);
      return reply.status(201).send(brand);
    } catch (err) {
      return handleBrandError(err, reply);
    }
  });

  // Get brand details
  app.get('/:brandId', { preHandler: guard }, async (request, reply) => {
    const { sub } = getAuthUser(request);
    const { brandId } = request.params as { brandId: string };
    try {
      const brand = await app.brandService.get(sub, brandId);
      return reply.send(brand);
    } catch (err) {
      return handleBrandError(err, reply);
    }
  });

  // Update brand (ADMIN or OWNER)
  app.patch('/:brandId', { preHandler: guard }, async (request, reply) => {
    const { sub } = getAuthUser(request);
    const { brandId } = request.params as { brandId: string };
    const result = updateBrandSchema.safeParse(request.body);
    if (!result.success) return reply.status(400).send({ error: result.error.flatten() });
    try {
      const brand = await app.brandService.update(sub, brandId, result.data);
      return reply.send(brand);
    } catch (err) {
      return handleBrandError(err, reply);
    }
  });

  // Delete brand (OWNER only)
  app.delete('/:brandId', { preHandler: guard }, async (request, reply) => {
    const { sub } = getAuthUser(request);
    const { brandId } = request.params as { brandId: string };
    try {
      await app.brandService.remove(sub, brandId);
      return reply.status(204).send();
    } catch (err) {
      return handleBrandError(err, reply);
    }
  });

  // --- Facilities ---

  app.get('/:brandId/facilities', { preHandler: guard }, async (request, reply) => {
    const { sub } = getAuthUser(request);
    const { brandId } = request.params as { brandId: string };
    try {
      const facilities = await app.brandService.listFacilities(sub, brandId);
      return reply.send(facilities);
    } catch (err) {
      return handleBrandError(err, reply);
    }
  });

  // Assign one of the requester's own facilities to the brand
  app.put('/:brandId/facilities/:facilityId', { preHandler: guard }, async (request, reply) => {
    const { sub } = getAuthUser(request);
    const { brandId, facilityId } = request.params as { brandId: string; facilityId: string };
    try {
      await app.brandService.assignFacility(sub, brandId, facilityId);
      return reply.status(204).send();
    } catch (err) {
      return handleBrandError(err, reply);
    }
  });

  // Remove a facility from the brand
  app.delete('/:brandId/facilities/:facilityId', { preHandler: guard }, async (request, reply) => {
    const { sub } = getAuthUser(request);
    const { brandId, facilityId } = request.params as { brandId: string; facilityId: string };
    try {
      await app.brandService.unassignFacility(sub, brandId, facilityId);
      return reply.status(204).send();
    } catch (err) {
      return handleBrandError(err, reply);
    }
  });

  // --- Members ---

  app.get('/:brandId/members', { preHandler: guard }, async (request, reply) => {
    const { sub } = getAuthUser(request);
    const { brandId } = request.params as { brandId: string };
    try {
      const members = await app.brandService.listMembers(sub, brandId);
      return reply.send(members);
    } catch (err) {
      return handleBrandError(err, reply);
    }
  });

  // Invite a member by email (ADMIN or OWNER)
  app.post('/:brandId/members', { preHandler: guard }, async (request, reply) => {
    const { sub } = getAuthUser(request);
    const { brandId } = request.params as { brandId: string };
    const result = addMemberSchema.safeParse(request.body);
    if (!result.success) return reply.status(400).send({ error: result.error.flatten() });
    try {
      const member = await app.brandService.addMember(
        sub,
        brandId,
        result.data.email,
        result.data.role
      );
      return reply.status(201).send(member);
    } catch (err) {
      return handleBrandError(err, reply);
    }
  });

  // Update a member's role (OWNER only)
  app.patch('/:brandId/members/:userId', { preHandler: guard }, async (request, reply) => {
    const { sub } = getAuthUser(request);
    const { brandId, userId } = request.params as { brandId: string; userId: string };
    const result = updateMemberRoleSchema.safeParse(request.body);
    if (!result.success) return reply.status(400).send({ error: result.error.flatten() });
    try {
      const member = await app.brandService.updateMemberRole(
        sub,
        brandId,
        userId,
        result.data.role
      );
      return reply.send(member);
    } catch (err) {
      return handleBrandError(err, reply);
    }
  });

  // Remove a member (ADMIN or OWNER)
  app.delete('/:brandId/members/:userId', { preHandler: guard }, async (request, reply) => {
    const { sub } = getAuthUser(request);
    const { brandId, userId } = request.params as { brandId: string; userId: string };
    try {
      await app.brandService.removeMember(sub, brandId, userId);
      return reply.status(204).send();
    } catch (err) {
      return handleBrandError(err, reply);
    }
  });

  // --- Analytics ---

  app.get('/:brandId/analytics', { preHandler: guard }, async (request, reply) => {
    const { sub } = getAuthUser(request);
    const { brandId } = request.params as { brandId: string };
    const { days } = request.query as { days?: string };
    try {
      const analytics = await app.brandService.getAnalytics(
        sub,
        brandId,
        days ? Math.min(Math.max(Number(days), 7), 90) : 30
      );
      return reply.send(analytics);
    } catch (err) {
      return handleBrandError(err, reply);
    }
  });
}
