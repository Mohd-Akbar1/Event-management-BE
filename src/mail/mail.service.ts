import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

export interface RegistrationEmailPayload {
  to: string;
  participantName: string;
  eventName: string;
  registrationCode: string;
  ticketCategoryName: string;
  eventDate: string;
  eventTime: string;
  venue: string;
}

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  constructor(private readonly configService: ConfigService) {}

  async sendRegistrationConfirmation(
    payload: RegistrationEmailPayload,
  ): Promise<{ sent: boolean; reason?: string }> {
    const host = this.configService.get<string>('SMTP_HOST')?.trim();
    const portRaw = this.configService.get<string>('SMTP_PORT')?.trim();
    const user = this.configService.get<string>('SMTP_USER')?.trim();
    const pass = this.configService.get<string>('SMTP_PASSWORD')?.trim();
    const from =
      this.configService.get<string>('SMTP_FROM')?.trim() ||
      'EventFlow <noreply@eventflow.local>';

    if (!host || !portRaw || !user || !pass) {
      this.logger.warn(
        `Email delivery skipped (SMTP credentials unavailable). Confirmation for ${payload.to} | Reg ID: ${payload.registrationCode} | Event: ${payload.eventName}`,
      );
      return { sent: false, reason: 'SMTP not configured' };
    }

    const port = Number(portRaw);
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
    });

    const subject = `Registration Confirmed: ${payload.eventName} (${payload.registrationCode})`;
    const text = [
      `Hello ${payload.participantName},`,
      '',
      `Your free registration for ${payload.eventName} is confirmed!`,
      `Registration ID: ${payload.registrationCode}`,
      `Ticket Category: ${payload.ticketCategoryName}`,
      `Date & Time: ${payload.eventDate} (${payload.eventTime})`,
      `Venue: ${payload.venue}`,
      '',
      'Please keep your Registration ID handy for event check-in.',
    ].join('\n');

    const html = `
      <div style="font-family: Inter, Arial, sans-serif; max-width: 560px; margin: 0 auto; color: #202438;">
        <div style="background: #171C35; color: #FFFFFF; padding: 24px; border-radius: 12px 12px 0 0;">
          <h2 style="margin: 0; font-size: 20px;">Registration Confirmed</h2>
          <p style="margin: 6px 0 0; color: #CBD5E1; font-size: 13px;">${payload.eventName}</p>
        </div>
        <div style="border: 1px solid #E5E7EB; border-top: none; padding: 24px; border-radius: 0 0 12px 12px;">
          <p style="margin-top: 0;">Hi <strong>${payload.participantName}</strong>,</p>
          <p>Your free seat has been reserved. Keep your Registration ID handy for check-in:</p>
          <div style="background: #F3F1FE; border: 1px solid #6758E8; border-radius: 8px; padding: 14px; text-align: center; margin: 16px 0;">
            <span style="font-size: 11px; text-transform: uppercase; color: #777F91; display: block;">Registration ID</span>
            <strong style="font-size: 20px; color: #6758E8; font-family: monospace;">${payload.registrationCode}</strong>
          </div>
          <table style="width: 100%; font-size: 13px; border-collapse: collapse;">
            <tr><td style="padding: 6px 0; color: #777F91;">Ticket Category</td><td style="padding: 6px 0; font-weight: 600;">${payload.ticketCategoryName}</td></tr>
            <tr><td style="padding: 6px 0; color: #777F91;">Date & Time</td><td style="padding: 6px 0; font-weight: 600;">${payload.eventDate} • ${payload.eventTime}</td></tr>
            <tr><td style="padding: 6px 0; color: #777F91;">Venue</td><td style="padding: 6px 0; font-weight: 600;">${payload.venue}</td></tr>
          </table>
        </div>
      </div>
    `;

    try {
      await transporter.sendMail({
        from,
        to: payload.to,
        subject,
        text,
        html,
      });
      this.logger.log(
        `Confirmation email sent to ${payload.to} (${payload.registrationCode})`,
      );
      return { sent: true };
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      this.logger.error(
        `Failed to send confirmation email to ${payload.to}: ${msg}`,
      );
      return { sent: false, reason: msg };
    }
  }
}
