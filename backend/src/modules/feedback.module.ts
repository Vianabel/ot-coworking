import { Module } from '@nestjs/common';
import { FeedbackService } from '../services/feedback.service';
import { FeedbackController } from '../controllers/feedback.controller';
import { PrismaService } from '../prisma.service';
import { FeedbackRepository } from '../repositories/feedback.repository';
import { UserRepository } from '../repositories/user.repository';
import { RentalRepository } from '../repositories/rental.repository';

@Module({
  controllers: [FeedbackController],
  providers: [
    FeedbackService,
    PrismaService,
    FeedbackRepository,
    UserRepository,
    RentalRepository,
  ],
})
export class FeedbackModule {}
