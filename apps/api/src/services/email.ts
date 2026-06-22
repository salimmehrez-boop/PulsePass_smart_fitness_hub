import nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  html: string;
}

export interface EmailService {
  send(message: EmailMessage): Promise<void>;
}

function createConsoleTransport(): Transporter {
  return nodemailer.createTransport({
    jsonTransport: true,
  });
}

function createSmtpTransport(): Transporter {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT ?? '587');
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const secure = process.env.SMTP_SECURE === 'true';

  if (!host) {
    throw new Error('SMTP_HOST is required when using SMTP transport');
  }

  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth: user && pass ? { user, pass } : undefined,
  });
}

export function createEmailService(): EmailService {
  const mode = process.env.EMAIL_TRANSPORT ?? 'console';

  const fromAddress = process.env.EMAIL_FROM ?? 'noreply@pulsepass.app';
  const fromName = process.env.EMAIL_FROM_NAME ?? 'PulsePass';

  const transport = mode === 'smtp' ? createSmtpTransport() : createConsoleTransport();

  return {
    async send(message: EmailMessage): Promise<void> {
      const envelope = {
        from: `"${fromName}" <${fromAddress}>`,
        to: message.to,
        subject: message.subject,
        text: message.text,
        html: message.html,
      };

      if (mode === 'console') {
        const info = await transport.sendMail(envelope);
        console.warn('--- Email logged (console transport) ---');
        console.warn(`To: ${message.to}`);
        console.warn(`Subject: ${message.subject}`);
        console.warn(`Text: ${message.text}`);
        console.warn(`JSON: ${info.message}`);
        console.warn('----------------------------------------');
        return;
      }

      await transport.sendMail(envelope);
    },
  };
}
