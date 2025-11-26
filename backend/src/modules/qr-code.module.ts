import { Module } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { PaymentRepository } from '../repositories/payment.repository';
import { QrCodeController } from '../controllers/qr-code.controller';
import { QrCodeService } from '../services/qr-code.service';

@Module({
  controllers: [QrCodeController],
  providers: [PrismaService, QrCodeService, PaymentRepository],
})
export class QrCodeModule {}
