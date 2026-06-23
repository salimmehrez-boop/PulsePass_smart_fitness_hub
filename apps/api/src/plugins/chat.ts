import fp from 'fastify-plugin';
import type { FastifyInstance } from 'fastify';
import { Server, type Socket } from 'socket.io';
import { loadJwtKeys } from '../lib/jwtKeys.js';
import jwt from 'jsonwebtoken';

declare module 'fastify' {
  interface FastifyInstance {
    io: Server;
  }
}

interface SocketUser {
  sub: string;
  email: string;
  role: string;
}

declare module 'socket.io' {
  interface Socket {
    user: SocketUser;
  }
}

export const chatPlugin = fp(
  async (app: FastifyInstance) => {
    const { publicKey } = loadJwtKeys();

    const io = new Server(app.server, {
      cors: { origin: true, credentials: true },
      path: '/ws',
    });

    io.use((socket: Socket, next) => {
      const token =
        (socket.handshake.auth as Record<string, unknown>).token ??
        socket.handshake.headers.authorization?.replace('Bearer ', '');

      if (!token || typeof token !== 'string') {
        return next(new Error('Authentication required'));
      }

      try {
        const payload = jwt.verify(token, publicKey, { algorithms: ['RS256'] }) as SocketUser;
        socket.user = payload;
        next();
      } catch {
        next(new Error('Invalid token'));
      }
    });

    io.on('connection', (socket: Socket) => {
      socket.join(socket.user.sub);
      app.log.debug({ userId: socket.user.sub }, 'socket connected');

      // Event catalog: subscribe to real-time place updates for a set of events
      socket.on('events:watch', (eventIds: unknown) => {
        if (!Array.isArray(eventIds)) return;
        for (const id of eventIds) {
          if (typeof id === 'string') socket.join(`event:${id}:places`);
        }
      });

      socket.on('events:unwatch', (eventIds: unknown) => {
        if (!Array.isArray(eventIds)) return;
        for (const id of eventIds) {
          if (typeof id === 'string') socket.leave(`event:${id}:places`);
        }
      });

      // Wall: subscribe to real-time wall updates for an event
      socket.on('wall:watch', (eventId: unknown) => {
        if (typeof eventId !== 'string') return;
        socket.join(`event:${eventId}:wall`);
      });

      socket.on('wall:unwatch', (eventId: unknown) => {
        if (typeof eventId !== 'string') return;
        socket.leave(`event:${eventId}:wall`);
      });

      socket.on('disconnect', () => {
        app.log.debug({ userId: socket.user.sub }, 'socket disconnected');
      });
    });

    app.decorate('io', io);

    app.addHook('onClose', async () => {
      await io.close();
    });
  },
  { name: 'chatPlugin' }
);
