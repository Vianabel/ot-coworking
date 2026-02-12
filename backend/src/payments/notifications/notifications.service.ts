import { Injectable } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../../prisma.service';
import { EmailService } from '../../email/email.service';
import { PushService } from '../../push/push.service';

@Injectable()
export class NotificationService {
  constructor(
    private prisma: PrismaService,
    private emailService: EmailService,
    private pushService: PushService,
  ) {}

  @Cron(CronExpression.EVERY_10_MINUTES)
  async checkUpcomingRentals() {
    const now = new Date();
    const oneHourLater = new Date(now.getTime() + 60 * 60 * 1000);

    const upcomingRentals = await this.prisma.rentalRecord.findMany({
      where: {
        status: 'completed',
        time_start: {
          gte: now,
          lte: oneHourLater,
        },
        startNotificationSent: false,
        notificationAttempts: { lt: 3 },
      },
      include: {
        User: true,
        Coworking: true,
      },
    });

    for (const rental of upcomingRentals) {
      const success = await this.emailService.sendRentalStartNotification(
        rental.User.email,
        rental.User.name || 'Пользователь',
        rental.Coworking.name,
        rental.time_start,
        rental.time_end,
      );

      await this.prisma.rentalRecord.update({
        where: { id: rental.id },
        data: {
          startNotificationSent: success,
          notificationAttempts: { increment: 1 },
        },
      });

      await this.prisma.rentalRecord.update({
        where: { id: rental.id },
        data: {
          notificationAttempts: { increment: 1 },
        },
      });
    }
  }

  @Cron('*/10 * * * * *')
  @Cron(CronExpression.EVERY_5_MINUTES)
  async sendPush30MinutesBeforeEnd() {
    const now = new Date();
    const targetTimeStart = new Date(now.getTime() + 28 * 60 * 1000);
    const targetTimeEnd = new Date(now.getTime() + 32 * 60 * 1000);

    const rentals = await this.prisma.rentalRecord.findMany({
      where: {
        status: 'completed',
        time_end: {
          gte: targetTimeStart,
          lte: targetTimeEnd,
        },
        push30minSent: false,
        push30minAttempts: { lt: 3 },
      },
      include: {
        User: true,
        Coworking: true,
      },
    });

    for (const rental of rentals) {
      const title = 'Аренда скоро закончится';
      const body = `${rental.Coworking.name} — осталось 30 минут. Продлите при необходимости.`;
      const url = '/rentals';

      let success = false;
      await this.pushService.sendToUser(rental.userId, title, body, url);
      success = true;

      await this.prisma.rentalRecord.update({
        where: { id: rental.id },
        data: {
          push30minSent: success,
          push30minAttempts: { increment: 1 },
        },
      });
    }
  }

  @Cron(CronExpression.EVERY_5_MINUTES)
  async sendPush15MinutesBeforeEnd() {
    const now = new Date();
    const targetTimeStart = new Date(now.getTime() + 13 * 60 * 1000);
    const targetTimeEnd = new Date(now.getTime() + 17 * 60 * 1000);

    const rentals = await this.prisma.rentalRecord.findMany({
      where: {
        status: 'completed',
        time_end: {
          gte: targetTimeStart,
          lte: targetTimeEnd,
        },
        push15minSent: false,
        push15minAttempts: { lt: 3 },
      },
      include: {
        User: true,
        Coworking: true,
      },
    });

    for (const rental of rentals) {
      const title = 'Аренда заканчивается через 15 минут';
      const body = `${rental.Coworking.name}. Не забудьте освободить помещение вовремя.`;
      const url = '/rentals';

      let success = false;
      await this.pushService.sendToUser(rental.userId, title, body, url);
      success = true;

      await this.prisma.rentalRecord.update({
        where: { id: rental.id },
        data: {
          push15minSent: success,
          push15minAttempts: { increment: 1 },
        },
      });
    }
  }

  @Cron(CronExpression.EVERY_10_MINUTES)
  async checkCompletedRentals() {
    const now = new Date();
    const tenMinutesAgo = new Date(now.getTime() - 10 * 60 * 1000);
    const completedRentals = await this.prisma.rentalRecord.findMany({
      where: {
        status: 'completed',
        time_end: {
          lte: now,
          gte: tenMinutesAgo,
        },
        endNotificationSent: false,
        notificationAttempts: { lt: 3 },
      },
      include: {
        User: true,
        Coworking: true,
      },
    });

    for (const rental of completedRentals) {
      const success = await this.emailService.sendRentalEndNotification(
        rental.User.email,
        rental.User.name || 'Пользователь',
        rental.Coworking.name,
        rental.time_start,
        rental.time_end,
      );

      await this.prisma.rentalRecord.update({
        where: { id: rental.id },
        data: {
          endNotificationSent: success,
          notificationAttempts: { increment: 1 },
        },
      });

      await this.prisma.rentalRecord.update({
        where: { id: rental.id },
        data: {
          notificationAttempts: { increment: 1 },
        },
      });
    }
  }

  async sendImmediateStartNotification(rentalRecordId: number) {
    const rental = await this.prisma.rentalRecord.findUnique({
      where: { id: rentalRecordId },
      include: {
        User: true,
        Coworking: true,
      },
    });

    if (!rental || rental.startNotificationSent) {
      return false;
    }

    const success = await this.emailService.sendRentalStartNotification(
      rental.User.email,
      rental.User.name || 'Пользователь',
      rental.Coworking.name,
      rental.time_start,
      rental.time_end,
    );

    if (success) {
      await this.prisma.rentalRecord.update({
        where: { id: rentalRecordId },
        data: { startNotificationSent: true },
      });
    }

    return success;
  }
}
