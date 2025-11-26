import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import * as crypto from 'crypto';
import { PaymentRepository } from '../repositories/payment.repository';

@Injectable()
export class QrCodeService {
  constructor(private readonly paymentRepository: PaymentRepository) {}

  async getQRCode(paymentId: string, userId: string) {
    const payment = await this.paymentRepository.findPaymentWithDetails(
      paymentId,
      userId,
    );

    if (!payment) throw new NotFoundException('Платёж не найден');
    if (payment.paymentStatus !== 'succeeded') {
      throw new ForbiddenException(
        'QR-код доступен только для успешных платежей',
      );
    }
    if (!payment.qrCodeData || !payment.accessCode) {
      throw new NotFoundException('QR-код еще не сгенерирован');
    }

    return {
      signedData: payment.qrCodeData,
      accessCode: payment.accessCode,
    };
  }

  async validateQRCode(signedData: string) {
    try {
      const data = JSON.parse(signedData);

      const expectedSignature = crypto
        .createHmac('sha256', process.env.QR_CODE_SECRET || 'default-secret')
        .update(JSON.stringify({ ...data, signature: undefined }))
        .digest('hex');

      if (data.signature !== expectedSignature) {
        throw new UnauthorizedException('Неверная подпись');
      }

      const rental = await this.paymentRepository.findRentalWithDetails(
        data.rentalRecordId,
      );
      if (!rental || rental.status !== 'completed') {
        throw new ForbiddenException('Аренда не активна');
      }

      const now = new Date();
      const startTime = new Date(rental.time_start);
      const endTime = new Date(rental.time_end);

      if (now < startTime || now > endTime) {
        throw new ForbiddenException('Время аренды не корректно');
      }

      return {
        valid: true,
        rental: {
          coworkingName: rental.Coworking.name,
          timeStart: rental.time_start,
          timeEnd: rental.time_end,
          userName: rental.User.name,
        },
      };
    } catch (error) {
      throw new NotFoundException('QR‑код отсутствует или некорректен');
    }
  }

  async validateAccessCode(accessCode: string) {
    try {
      const activeRentals =
        await this.paymentRepository.findActiveRentalsWithDetails();

      for (const rental of activeRentals) {
        if (!rental.Payment) continue;

        const expectedCode = this.generateAccessCode(
          rental.Payment.paymentId,
          rental.id,
          rental.time_start,
          rental.time_end,
        );

        if (expectedCode === accessCode) {
          return {
            valid: true,
            rental: {
              coworkingName: rental.Coworking.name,
              timeStart: rental.time_start,
              timeEnd: rental.time_end,
              userName: rental.User.name,
              paymentId: rental.Payment.paymentId,
            },
          };
        }
      }

      throw new UnauthorizedException('Код доступа неверный');
    } catch (error) {
      if (error instanceof BadRequestException) throw error;
      throw new InternalServerErrorException('Error validating access code');
    }
  }

  generateAccessCode(
    paymentId: string,
    rentalRecordId: number,
    timeStart: Date,
    timeEnd: Date,
  ): string {
    const dataString = `${paymentId}-${rentalRecordId}-${timeStart.getTime()}-${timeEnd.getTime()}`;
    const hash = crypto
      .createHmac('sha256', process.env.QR_CODE_SECRET || 'default-secret')
      .update(dataString)
      .digest('hex');
    const numericHash = parseInt(hash.substring(0, 6), 16);
    return (numericHash % 1000000).toString().padStart(6, '0');
  }

  generateQRCodeData(
    paymentId: string,
    rentalRecordId: number,
    coworkingId: number,
    userId: string,
    accessCode: string,
    timeStart: Date,
    timeEnd: Date,
  ): string {
    const qrPayload = {
      paymentId,
      rentalRecordId,
      coworkingId,
      userId,
      accessCode,
      timestamp: new Date().toISOString(),
      timeStart,
      timeEnd,
    };

    const signature = crypto
      .createHmac('sha256', process.env.QR_CODE_SECRET || 'default-secret')
      .update(JSON.stringify(qrPayload))
      .digest('hex');

    return JSON.stringify({ ...qrPayload, signature });
  }
}
