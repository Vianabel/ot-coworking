import { Module } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { PaymentRepository } from '../payments/repositories/payment.repository';
import { RentalRepository } from '../payments/repositories/rental.repository';
import { QrCodeController } from './qr-code.controller';
import { QrCodeService } from './qr-code.service';
import { LoggerModule } from 'nestjs-pino';
import { MetricsModule } from '../metrics/metrics.module';

@Module({
  imports: [LoggerModule, MetricsModule],
  controllers: [QrCodeController],
  providers: [
    PrismaService,
    QrCodeService,
    PaymentRepository,
    RentalRepository,
  ],
})
export class QrCodeModule {}
