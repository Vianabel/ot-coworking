import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { EmailService } from '../../email/email.service';
import { NotificationService } from './notifications.service';
import { PrismaService } from '../../prisma.service';
import { EmailModule } from '../../email/email.module';
import { MetricsModule } from '../../metrics/metrics.module';
import { PushModule } from '../../push/push.module';

@Module({
  imports: [ScheduleModule.forRoot(), EmailModule, MetricsModule, PushModule],
  providers: [EmailService, NotificationService, PrismaService],
  exports: [EmailService, NotificationService],
})
export class NotificationModule {}
