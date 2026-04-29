import {
  Controller,
  Get,
  Post,
  Query,
  Body,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { WebhookService } from './webhook.service';

@Controller('webhook')
export class WebhookController {
  constructor(
    private config: ConfigService,
    private webhookService: WebhookService,
  ) {}

  // ✅ META VERIFICATION (GET)
  @Get()
  verifyWebhook(
    @Query('hub.mode') mode: string,
    @Query('hub.verify_token') token: string,
    @Query('hub.challenge') challenge: string,
  ) {
    const VERIFY_TOKEN = this.config.get<string>('VERIFY_TOKEN');

    if (mode === 'subscribe' && token === VERIFY_TOKEN) {
      return challenge; // Meta expects plain text response
    }

    return 'Forbidden';
  }

  // ✅ MESSENGER EVENTS (POST)
  @Post()
  @HttpCode(HttpStatus.OK)
  receiveWebhook(@Body() body: any) {
    this.webhookService.handleIncomingEvent(body);

    return 'EVENT_RECEIVED';
  }
}