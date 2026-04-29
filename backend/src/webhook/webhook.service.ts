import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class WebhookService {
  private readonly logger = new Logger(WebhookService.name);
  private readonly allowedSenderIds: Set<string>;
  private readonly allowAllSenders: boolean;
  private readonly replyText: string;
  private readonly accessToken?: string;

  constructor(
    private readonly config: ConfigService,
    private readonly http: HttpService,
  ) {
    const allowlistRaw =
      this.config.get<string>('WEBHOOK_ALLOWED_SENDER_IDS') ?? '';

    const allowTokens = allowlistRaw
      .split(',')
      .map((id) => id.trim())
      .filter(Boolean);

    this.allowAllSenders = allowTokens.some(
      (token) => token === '*' || token.toLowerCase() === 'all',
    );

    this.allowedSenderIds = new Set(
      allowTokens.filter(
        (token) => token !== '*' && token.toLowerCase() !== 'all',
      ),
    );

    this.replyText = this.config.get<string>('WEBHOOK_REPLY_TEXT') ?? 'Hello world';
    this.accessToken = this.config.get<string>('MESSENGER_ACCESS_TOKEN');
  }

  handleIncomingEvent(body: any) {
    if (body.object !== 'page') return;

    const entries = Array.isArray(body.entry) ? body.entry : [];

    entries.forEach((entry) => {
      const events = Array.isArray(entry.messaging) ? entry.messaging : [];

      events.forEach((event) => {
        const senderId = event?.sender?.id;
        if (!senderId) return;

        if (event.message?.is_echo) return; // Skip Page echo

        const isAllowed = this.isAllowedSender(senderId);

        if (event.message?.text) {
          this.logger.log(`Message from user: ${event.message.text}`);
          this.logger.log(`Sender ID: ${senderId}`);

          if (isAllowed) {
            void this.sendTextMessage(senderId, this.replyText);
          }
        }

        if (event.postback?.payload) {
          this.logger.log(`Postback: ${event.postback.payload}`);

          if (isAllowed) {
            void this.sendTextMessage(senderId, this.replyText);
          }
        }
      });
    });
  }

  private isAllowedSender(senderId: string): boolean {
    if (this.allowAllSenders) return true;
    if (this.allowedSenderIds.size === 0) return false;

    return this.allowedSenderIds.has(senderId);
  }

  private async sendTextMessage(recipientId: string, text: string): Promise<void> {
    if (!this.accessToken) {
      this.logger.warn('MESSENGER_ACCESS_TOKEN is not configured.');
      return;
    }

    const url = 'https://graph.facebook.com/v19.0/me/messages';
    const payload = {
      messaging_type: 'RESPONSE',
      recipient: { id: recipientId },
      message: { text },
    };

    try {
      await firstValueFrom(
        this.http.post(url, payload, {
          params: { access_token: this.accessToken },
        }),
      );
    } catch (error) {
      const err = error as Error;
      this.logger.error(
        'Failed to send Messenger reply.',
        err?.stack ?? String(err),
      );
    }
  }
}