import nodemailer from 'nodemailer';
import type { NotificationDeliveryRecord } from '../../db/schema.ts';
import {
  buildAdminNewOrderEmailHtml,
  buildOrderEmailHtml,
  type NotificationOrderContext,
} from './templates.ts';

function getGmailTransporter() {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;

  if (!user || !pass) {
    return null;
  }

  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user,
      pass,
    },
  });
}

async function sendMailViaGmail(params: {
  to: string;
  subject: string;
  html: string;
  trackingCode: string;
}): Promise<NotificationDeliveryRecord> {
  const gmailUser = process.env.GMAIL_USER;
  const gmailAppPassword = process.env.GMAIL_APP_PASSWORD;
  const timestamp = new Date().toISOString();

  if (!gmailUser || !gmailAppPassword) {
    console.info('[Gmail SMTP Dev Log] Email skipped (missing GMAIL_USER or GMAIL_APP_PASSWORD):', {
      from: `"Veloura Hair" <${gmailUser || 'concierge@velourahair.com'}>`,
      to: params.to,
      subject: params.subject,
      trackingCode: params.trackingCode,
    });
    return {
      channel: 'EMAIL',
      status: 'SIMULATED',
      provider: 'Gmail SMTP (Dev Console)',
      recipient: params.to,
      timestamp,
      detail: 'GMAIL_APP_PASSWORD not set; email payload logged to server console.',
    };
  }

  try {
    const transporter = getGmailTransporter();
    if (!transporter) {
      throw new Error('Failed to initialize Gmail SMTP transporter.');
    }

    await transporter.sendMail({
      from: `"Veloura Hair" <${gmailUser}>`,
      to: params.to,
      subject: params.subject,
      html: params.html,
    });

    return {
      channel: 'EMAIL',
      status: 'SENT',
      provider: 'Gmail SMTP',
      recipient: params.to,
      timestamp,
    };
  } catch (error) {
    console.error('Gmail SMTP send error:', error);
    return {
      channel: 'EMAIL',
      status: 'FAILED',
      provider: 'Gmail SMTP',
      recipient: params.to,
      timestamp,
      detail: error instanceof Error ? error.message.slice(0, 140) : 'SMTP error.',
    };
  }
}

export async function sendOrderEmail(
  ctx: NotificationOrderContext,
  kind: 'CONFIRMATION' | 'STATUS_UPDATE' = 'STATUS_UPDATE'
): Promise<NotificationDeliveryRecord> {
  const { subject, html } = buildOrderEmailHtml(ctx, kind);
  return sendMailViaGmail({
    to: ctx.customerEmail,
    subject,
    html,
    trackingCode: ctx.trackingCode,
  });
}

export async function sendAdminNewOrderEmail(
  ctx: NotificationOrderContext
): Promise<NotificationDeliveryRecord | null> {
  const adminEmail = process.env.ADMIN_EMAIL || process.env.GMAIL_USER;
  if (!adminEmail) {
    console.info('[Gmail SMTP Dev Log] Admin new-order alert skipped (ADMIN_EMAIL not set):', {
      trackingCode: ctx.trackingCode,
      total: ctx.totalAmountFormatted,
    });
    return null;
  }

  const { subject, html } = buildAdminNewOrderEmailHtml(ctx);
  return sendMailViaGmail({
    to: adminEmail,
    subject,
    html,
    trackingCode: ctx.trackingCode,
  });
}
