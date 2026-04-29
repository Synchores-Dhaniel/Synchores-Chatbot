import { Injectable } from '@nestjs/common';

@Injectable()
export class WebhookService {

  handleIncomingEvent(body: any) {
    if (body.object === 'page') {

      body.entry.forEach((entry) => {
        const event = entry.messaging?.[0];

        if (!event) return;

        const senderId = event.sender.id;

        // User message
        if (event.message?.text) {
          console.log('Message from user:', event.message.text);
          console.log('Sender ID:', senderId);

          // 👉 HERE you connect OpenAI / OpenClaw / logic engine
        }

        // Postback (button clicks)
        if (event.postback) {
          console.log('Postback:', event.postback.payload);
        }
      });
    }
  }
}