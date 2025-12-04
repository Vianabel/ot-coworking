import { Module } from '@nestjs/common';
import { FeedbackService } from './feedback.service';
import { FeedbackController } from './feedback.controller';
import { PrismaService } from '../prisma.service';
import { FeedbackRepository } from './feedback.repository';
import { UserRepository } from '../repositories/user.repository';
import { RentalRepository } from '../repositories/rental.repository';
import { MetricsModule } from '../metrics/metrics.module';

@Module({
  controllers: [FeedbackController],
  providers: [
    FeedbackService,
    PrismaService,
    FeedbackRepository,
    UserRepository,
    RentalRepository,
  ],
  imports: [MetricsModule],
})
export class FeedbackModule {}
