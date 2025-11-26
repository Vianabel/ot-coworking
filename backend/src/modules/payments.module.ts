import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { PaymentsService } from '../services/payments.service';
import { PaymentsController } from '../controllers/payments.controller';
import { PrismaService } from '../prisma.service';
import { NotificationModule } from './notifications.module';
import { PaymentRepository } from '../repositories/payment.repository';
import { CoworkingRepository } from '../repositories/coworking.repository';
import { UserRepository } from '../repositories/user.repository';
import { QrCodeService } from '../services/qr-code.service';

@Module({
  imports: [HttpModule, NotificationModule],
  controllers: [PaymentsController],
  providers: [
    PaymentsService,
    PrismaService,
    QrCodeService,
    PaymentRepository,
    CoworkingRepository,
    UserRepository,
  ],
})
export class PaymentsModule {}
