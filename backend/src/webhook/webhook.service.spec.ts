import { Test, TestingModule } from '@nestjs/testing';
import { WebhookService } from './webhook.service';
import { ConfigService } from '@nestjs/config';
import { HttpService } from '@nestjs/axios';
import { of } from 'rxjs';

describe('WebhookService', () => {
  let service: WebhookService;
  let configService: { get: jest.Mock };
  let httpService: { post: jest.Mock };
  const createService = async (allowlistValue = '111') => {
    configService = {
      get: jest.fn((key: string) => {
        if (key === 'WEBHOOK_ALLOWED_SENDER_IDS') return allowlistValue;
        if (key === 'WEBHOOK_REPLY_TEXT') return 'Hello world';
        if (key === 'MESSENGER_ACCESS_TOKEN') return 'test-token';
        return undefined;
      }),
    };

    httpService = {
      post: jest.fn(() => of({ data: { ok: true } })),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        WebhookService,
        { provide: ConfigService, useValue: configService },
        { provide: HttpService, useValue: httpService },
      ],
    }).compile();

    service = module.get<WebhookService>(WebhookService);
  };

  beforeEach(async () => {
    await createService();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('replies to allowlisted sender text messages', () => {
    const body = {
      object: 'page',
      entry: [
        {
          messaging: [
            { sender: { id: '111' }, message: { text: 'Hello' } },
          ],
        },
      ],
    };

    service.handleIncomingEvent(body);

    expect(httpService.post).toHaveBeenCalledTimes(1);
  });

  it('does not reply to non-allowlisted senders', async () => {
    await createService('222');

    const body = {
      object: 'page',
      entry: [
        {
          messaging: [
            { sender: { id: '111' }, message: { text: 'Hello' } },
          ],
        },
      ],
    };

    service.handleIncomingEvent(body);

    expect(httpService.post).not.toHaveBeenCalled();
  });

  it('skips echo messages from the Page', () => {
    const body = {
      object: 'page',
      entry: [
        {
          messaging: [
            {
              sender: { id: '111' },
              message: { text: 'Echo', is_echo: true },
            },
          ],
        },
      ],
    };

    service.handleIncomingEvent(body);

    expect(httpService.post).not.toHaveBeenCalled();
  });

  it('replies to allowlisted sender postbacks', () => {
    const body = {
      object: 'page',
      entry: [
        {
          messaging: [
            { sender: { id: '111' }, postback: { payload: 'PING' } },
          ],
        },
      ],
    };

    service.handleIncomingEvent(body);

    expect(httpService.post).toHaveBeenCalledTimes(1);
  });
});
