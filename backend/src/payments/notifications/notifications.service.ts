import { Injectable } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../../prisma.service';
import { EmailService } from '../../email/email.service';

@Injectable()
export class NotificationService {
  constructor(
    private prisma: PrismaService,
    private emailService: EmailService,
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
