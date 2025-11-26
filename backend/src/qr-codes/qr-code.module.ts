import { Module } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { PaymentRepository } from '../payments/payment.repository';
import { QrCodeController } from './qr-code.controller';
import { QrCodeService } from './qr-code.service';

@Module({
  controllers: [QrCodeController],
  providers: [PrismaService, QrCodeService, PaymentRepository],
})
export class QrCodeModule {}
