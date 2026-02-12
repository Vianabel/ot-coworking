import { Injectable } from '@nestjs/common';
import * as webPush from 'web-push';
import { PrismaService } from '../prisma.service';

@Injectable()
export class PushService {
  constructor(private prisma: PrismaService) {
    const vapidSubject = process.env.VAPID_SUBJECT;
    const vapidPublicKey = process.env.VAPID_PUBLIC_KEY;
    const vapidPrivateKey = process.env.VAPID_PRIVATE_KEY;

    if (!vapidSubject || !vapidPublicKey || !vapidPrivateKey) {
      throw new Error('VAPID keys are not configured');
    }

    webPush.setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey);
  }

  async sendToUser(userId: string, title: string, body: string, url?: string) {
    const subscriptions = await this.prisma.pushSubscription.findMany({
      where: { userId },
    });

    if (subscriptions.length === 0) return [];

    const payload = JSON.stringify({
      title,
      body,
      icon: '/logo192.png',
      badge: '/badge.png',
      data: { url: url || '/' },
    });

    const results = await Promise.allSettled(
      subscriptions.map(async (sub) => {
        await webPush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: {
              p256dh: sub.p256dh,
              auth: sub.auth,
            },
          },
          payload,
        );
      }),
    );

    return results;
  }

  async saveSubscription(
    userId: string,
    subscription: any,
    userAgent?: string,
  ) {
    await this.prisma.pushSubscription.deleteMany({
      where: { endpoint: subscription.endpoint },
    });

    return this.prisma.pushSubscription.create({
      data: {
        endpoint: subscription.endpoint,
        p256dh: subscription.keys.p256dh,
        auth: subscription.keys.auth,
        userId,
        userAgent,
      },
    });
  }

  async removeSubscription(endpoint: string) {
    return this.prisma.pushSubscription.deleteMany({
      where: { endpoint },
    });
  }
}
