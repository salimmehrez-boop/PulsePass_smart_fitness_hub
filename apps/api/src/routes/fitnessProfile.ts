import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { getAuthUser } from '../lib/auth.js';
import { FitnessProfileError } from '../services/fitnessProfile.js';

const fitnessGoalSchema = z.enum([
  'WEIGHT_LOSS',
  'MUSCLE_GAIN',
  'ENDURANCE',
  'FLEXIBILITY',
  'WELLNESS',
]);

const activityTypeSchema = z.enum([
  'YOGA',
  'PADEL',
  'SWIMMING',
  'CROSSFIT',
  'RUNNING',
  'PILATES',
  'MUSCULATION',
  'BOXING',
  'DANCE',
]);

const fitnessLevelSchema = z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'ATHLETE']);
const frequencySchema = z.enum(['DAILY', 'THREE_WEEK', 'TWO_WEEK', 'WEEKLY', 'OCCASIONAL']);

const updateProfileSchema = z.object({
  goals: z.array(fitnessGoalSchema).max(3).optional(),
  activities: z.array(activityTypeSchema).optional(),
  level: fitnessLevelSchema.optional(),
  frequency: frequencySchema.optional(),
  injuries: z.array(z.string().min(1)).optional(),
});

export async function fitnessProfileRoutes(app: FastifyInstance) {
  app.get('/', { preHandler: [app.authenticate] }, async (request, reply) => {
    const authUser = getAuthUser(request);
    const profile = await app.fitnessProfileService.getProfile(authUser.sub);

    if (!profile) {
      return reply.status(404).send({ error: 'Profil fitness non trouvé.' });
    }

    return reply.send(profile);
  });

  app.patch('/', { preHandler: [app.authenticate] }, async (request, reply) => {
    const authUser = getAuthUser(request);
    const result = updateProfileSchema.safeParse(request.body);

    if (!result.success) {
      return reply.status(400).send({ error: result.error.flatten() });
    }

    try {
      const profile = await app.fitnessProfileService.updateProfile(authUser.sub, result.data);
      return reply.send(profile);
    } catch (error) {
      if (error instanceof FitnessProfileError) {
        return reply.status(400).send({ error: error.message });
      }
      throw error;
    }
  });
}
