import crypto from 'crypto';
import type { PrismaClient, User } from '@prisma/client';
import { addHours } from '../lib/dates.js';
import { hashToken } from '../lib/tokens.js';
import type { EmailService } from './email.js';

const VERIFICATION_TOKEN_TTL_HOURS = 24;
const RESEND_COOLDOWN_SECONDS = 60;

export interface EmailVerificationResult {
  success: boolean;
  message: string;
}

export function createEmailVerificationService(
  prisma: PrismaClient,
  emailService: EmailService,
  appUrl: string
) {
  function generateVerificationUrl(token: string): string {
    return `${appUrl}/auth/verify-email?token=${token}`;
  }

  async function sendVerificationEmail(user: User, token: string): Promise<void> {
    const verificationUrl = generateVerificationUrl(token);

    await emailService.send({
      to: user.email,
      subject: 'Vérifie ton adresse email — PulsePass',
      text: `Bonjour ${user.firstName ?? ''},\n\nMerci de t'être inscrit sur PulsePass. Clique sur le lien suivant pour vérifier ton adresse email :\n\n${verificationUrl}\n\nCe lien est valable 24 heures.\n\nL'équipe PulsePass`,
      html: `
        <div style="font-family: Montserrat, sans-serif; color: #d3e4fe; background: #031427; padding: 32px; max-width: 480px;">
          <h1 style="color: #c3f400;">PulsePass</h1>
          <p>Bonjour ${user.firstName ?? ''},</p>
          <p>Merci de t'être inscrit sur PulsePass. Clique sur le bouton ci-dessous pour vérifier ton adresse email.</p>
          <a href="${verificationUrl}" style="display: inline-block; background: #c3f400; color: #001428; padding: 14px 24px; border-radius: 9999px; text-decoration: none; font-weight: 700; margin: 16px 0;">Vérifier mon email</a>
          <p style="font-size: 12px; color: #7a9abf;">Ce lien est valable 24 heures. Si tu n'es pas à l'origine de cette demande, ignore cet email.</p>
        </div>
      `,
    });
  }

  async function createVerificationToken(userId: string): Promise<string> {
    await prisma.emailVerificationToken.deleteMany({
      where: { userId },
    });

    const rawToken = crypto.randomBytes(48).toString('hex');
    const tokenHash = hashToken(rawToken);

    await prisma.emailVerificationToken.create({
      data: {
        userId,
        tokenHash,
        expiresAt: addHours(new Date(), VERIFICATION_TOKEN_TTL_HOURS),
      },
    });

    return rawToken;
  }

  async function requestVerification(
    userId: string,
    force = false
  ): Promise<EmailVerificationResult> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { emailVerificationToken: true },
    });

    if (!user) {
      return { success: false, message: 'User not found' };
    }

    if (user.emailVerified) {
      return { success: true, message: 'Email already verified' };
    }

    if (!force && user.emailVerificationToken) {
      const elapsedSeconds = (Date.now() - user.emailVerificationToken.createdAt.getTime()) / 1000;
      if (elapsedSeconds < RESEND_COOLDOWN_SECONDS) {
        return {
          success: false,
          message: `Please wait ${Math.ceil(RESEND_COOLDOWN_SECONDS - elapsedSeconds)} seconds before resending`,
        };
      }
    }

    const rawToken = await createVerificationToken(userId);
    await sendVerificationEmail(user, rawToken);

    return { success: true, message: 'Verification email sent' };
  }

  async function verifyEmail(rawToken: string): Promise<EmailVerificationResult> {
    const tokenHash = hashToken(rawToken);

    const tokenRecord = await prisma.emailVerificationToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (!tokenRecord || tokenRecord.expiresAt < new Date()) {
      return { success: false, message: 'Invalid or expired verification token' };
    }

    await prisma.$transaction([
      prisma.user.update({
        where: { id: tokenRecord.userId },
        data: { emailVerified: new Date() },
      }),
      prisma.emailVerificationToken.delete({
        where: { id: tokenRecord.id },
      }),
    ]);

    return { success: true, message: 'Email verified successfully' };
  }

  return {
    requestVerification,
    verifyEmail,
    sendVerificationEmail,
  };
}

export type EmailVerificationService = ReturnType<typeof createEmailVerificationService>;
