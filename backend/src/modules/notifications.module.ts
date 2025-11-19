import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { EmailService } from '../services/email.service';
import { NotificationService } from '../services/notifications.service';
import { PrismaService } from '../prisma.service';
import { EmailModule } from './email.module';

@Module({
  imports: [ScheduleModule.forRoot(), EmailModule],
  providers: [EmailService, NotificationService, PrismaService],
  exports: [EmailService, NotificationService],
})
export class NotificationModule {}
