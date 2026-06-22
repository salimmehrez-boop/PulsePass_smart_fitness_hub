import crypto from 'crypto';
import type { PrismaClient, User } from '@prisma/client';
import { addHours } from '../lib/dates.js';
import { hashToken } from '../lib/tokens.js';
import { hashPassword } from '../lib/passwords.js';
import type { EmailService } from './email.js';

const RESET_TOKEN_TTL_HOURS = 1;

export interface PasswordResetResult {
  success: boolean;
  message: string;
}

export function createPasswordResetService(
  prisma: PrismaClient,
  emailService: EmailService,
  appUrl: string
) {
  function generateResetUrl(token: string): string {
    return `${appUrl}/auth/reset-password?token=${token}`;
  }

  async function sendResetEmail(user: User, token: string): Promise<void> {
    const resetUrl = generateResetUrl(token);

    await emailService.send({
      to: user.email,
      subject: 'Réinitialisation de ton mot de passe — PulsePass',
      text: `Bonjour ${user.firstName ?? ''},\n\nTu as demandé la réinitialisation de ton mot de passe PulsePass. Clique sur le lien suivant pour définir un nouveau mot de passe :\n\n${resetUrl}\n\nCe lien est valable 1 heure. Si tu n'es pas à l'origine de cette demande, ignore cet email.\n\nL'équipe PulsePass`,
      html: `
        <div style="font-family: Montserrat, sans-serif; color: #d3e4fe; background: #031427; padding: 32px; max-width: 480px;">
          <h1 style="color: #c3f400;">PulsePass</h1>
          <p>Bonjour ${user.firstName ?? ''},</p>
          <p>Tu as demandé la réinitialisation de ton mot de passe. Clique sur le bouton ci-dessous pour définir un nouveau mot de passe.</p>
          <a href="${resetUrl}" style="display: inline-block; background: #c3f400; color: #001428; padding: 14px 24px; border-radius: 9999px; text-decoration: none; font-weight: 700; margin: 16px 0;">Réinitialiser mon mot de passe</a>
          <p style="font-size: 12px; color: #7a9abf;">Ce lien est valable 1 heure. Si tu n'es pas à l'origine de cette demande, ignore cet email.</p>
        </div>
      `,
    });
  }

  async function requestReset(email: string): Promise<PasswordResetResult> {
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (!user) {
      // Return generic success to avoid user enumeration
      return { success: true, message: 'If the email exists, a reset link has been sent' };
    }

    await prisma.passwordResetToken.deleteMany({
      where: { userId: user.id },
    });

    const rawToken = crypto.randomBytes(48).toString('hex');
    const tokenHash = hashToken(rawToken);

    await prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash,
        expiresAt: addHours(new Date(), RESET_TOKEN_TTL_HOURS),
      },
    });

    try {
      await sendResetEmail(user, rawToken);
    } catch (err) {
      console.warn({ err, userId: user.id }, 'Failed to send password reset email');
      return { success: false, message: 'Failed to send reset email' };
    }

    return { success: true, message: 'If the email exists, a reset link has been sent' };
  }

  async function resetPassword(
    rawToken: string,
    newPassword: string
  ): Promise<PasswordResetResult> {
    const tokenHash = hashToken(rawToken);

    const tokenRecord = await prisma.passwordResetToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (!tokenRecord || tokenRecord.expiresAt < new Date() || tokenRecord.usedAt) {
      return { success: false, message: 'Invalid or expired reset token' };
    }

    const passwordHash = await hashPassword(newPassword);

    await prisma.$transaction([
      prisma.user.update({
        where: { id: tokenRecord.userId },
        data: { password: passwordHash },
      }),
      prisma.passwordResetToken.update({
        where: { id: tokenRecord.id },
        data: { usedAt: new Date() },
      }),
      prisma.refreshToken.updateMany({
        where: { userId: tokenRecord.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);

    return { success: true, message: 'Password reset successfully' };
  }

  return {
    requestReset,
    resetPassword,
    sendResetEmail,
  };
}

export type PasswordResetService = ReturnType<typeof createPasswordResetService>;
