import type { FastifyRequest } from 'fastify';

export interface AuthUser {
  sub: string;
  email: string;
  role: string;
}

export function getAuthUser(request: FastifyRequest): AuthUser {
  const payload = request.user as AuthUser;

  if (payload && typeof payload === 'object' && typeof payload.sub === 'string') {
    return payload;
  }

  throw new Error('Invalid auth user payload');
}
