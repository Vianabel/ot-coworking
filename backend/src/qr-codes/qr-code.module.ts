import { Module } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { PaymentRepository } from '../payments/payment.repository';
import { QrCodeController } from './qr-code.controller';
import { QrCodeService } from './qr-code.service';
import { LoggerModule } from 'nestjs-pino';

@Module({
  imports: [LoggerModule],
  controllers: [QrCodeController],
  providers: [PrismaService, QrCodeService, PaymentRepository],
})
export class QrCodeModule {}
