import { Module } from '@nestjs/common';
import { FeedbackService } from './feedback.service';
import { FeedbackController } from './feedback.controller';
import { PrismaService } from '../prisma.service';
import { FeedbackRepository } from './feedback.repository';
import { UserRepository } from '../repositories/user.repository';
import { RentalRepository } from '../payments/repositories/rental.repository';
import { MetricsModule } from '../metrics/metrics.module';
import { FeedbackMediaService } from './feedback-media.service';
import { S3Service } from '../pictures/s3.service';

@Module({
  controllers: [FeedbackController],
  providers: [
    FeedbackService,
    PrismaService,
    FeedbackRepository,
    UserRepository,
    RentalRepository,
    FeedbackMediaService,
    S3Service,
  ],
  imports: [MetricsModule],
})
export class FeedbackModule {}
