import type { PrismaClient } from '@prisma/client';
import { ReportReason } from '@prisma/client';

export { ReportReason };

export interface ModerationService {
  blockUser(blockerId: string, blockedId: string): Promise<void>;
  unblockUser(blockerId: string, blockedId: string): Promise<void>;
  reportUser(
    reporterId: string,
    reportedId: string,
    reason: ReportReason,
    details?: string
  ): Promise<void>;
  getBlockedIds(userId: string): Promise<string[]>;
  isBlocked(blockerId: string, blockedId: string): Promise<boolean>;
}

export class ModerationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ModerationError';
  }
}

export function createModerationService(prisma: PrismaClient): ModerationService {
  return {
    async blockUser(blockerId, blockedId) {
      if (blockerId === blockedId) {
        throw new ModerationError('Vous ne pouvez pas vous bloquer vous-même.');
      }
      const target = await prisma.user.findUnique({ where: { id: blockedId } });
      if (!target) throw new ModerationError('Utilisateur introuvable.');

      await prisma.userBlock.upsert({
        where: { blockerId_blockedId: { blockerId, blockedId } },
        create: { blockerId, blockedId },
        update: {},
      });
    },

    async unblockUser(blockerId, blockedId) {
      await prisma.userBlock.deleteMany({ where: { blockerId, blockedId } });
    },

    async reportUser(reporterId, reportedId, reason, details) {
      if (reporterId === reportedId) {
        throw new ModerationError('Vous ne pouvez pas vous signaler vous-même.');
      }
      const target = await prisma.user.findUnique({ where: { id: reportedId } });
      if (!target) throw new ModerationError('Utilisateur introuvable.');

      await prisma.userReport.create({
        data: { reporterId, reportedId, reason, details },
      });
    },

    async getBlockedIds(userId) {
      const blocks = await prisma.userBlock.findMany({
        where: { blockerId: userId },
        select: { blockedId: true },
      });
      return blocks.map(b => b.blockedId);
    },

    async isBlocked(blockerId, blockedId) {
      const block = await prisma.userBlock.findUnique({
        where: { blockerId_blockedId: { blockerId, blockedId } },
      });
      return block !== null;
    },
  };
}
