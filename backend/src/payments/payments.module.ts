import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { PaymentsService } from './payments.service';
import { PaymentsController } from './payments.controller';
import { PrismaService } from '../prisma.service';
import { NotificationModule } from './notifications/notifications.module';
import { PaymentRepository } from './payment.repository';
import { CoworkingRepository } from '../coworkings/coworking.repository';
import { UserRepository } from '../repositories/user.repository';
import { QrCodeService } from '../qr-codes/qr-code.service';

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
