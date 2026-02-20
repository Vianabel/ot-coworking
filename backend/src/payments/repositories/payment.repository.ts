import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma.service';
import { MetricsService } from '../../metrics/metrics.service';
import { PinoLogger } from 'nestjs-pino';
import { Payment, Prisma } from '@prisma/client';

type PaymentWithRental = Prisma.PaymentGetPayload<{
  include: {
    RentalRecord: {
      include: {
        User: true;
        Coworking: true;
        Payment: { orderBy: { createdAt: 'asc' } };
      };
    };
  };
}>;

type PaymentWithRentalBasic = Prisma.PaymentGetPayload<{
  include: { RentalRecord: { include: { Coworking: true; User: true } } };
}>;

type PaymentWithUserRental = Prisma.PaymentGetPayload<{
  include: {
    RentalRecord: {
      include: {
        User: true;
        Coworking: true;
        Payment: {
          where: { paymentStatus: 'succeeded' };
          orderBy: { createdAt: 'asc' };
        };
      };
    };
  };
}>;

type PaymentWithRentalCoworking = Prisma.PaymentGetPayload<{
  include: { RentalRecord: { include: { Coworking: true } } };
}>;

@Injectable()
export class PaymentRepository {
  constructor(
    private readonly prisma: PrismaService,
    private readonly metricsService: MetricsService,
    private readonly logger: PinoLogger,
  ) {
    this.logger.setContext(PaymentRepository.name);
  }

  async findPaymentById(paymentId: string): Promise<PaymentWithRental | null> {
    return this.metricsService.trackDatabaseQuery(
      'payments',
      'find_payment_by_id',
      'payment',
      async () => {
        this.logger.debug(`Поиск платежа по ID: ${paymentId}`);
        return this.prisma.payment.findUnique({
          where: { paymentId },
          include: {
            RentalRecord: {
              include: {
                User: true,
                Coworking: true,
                Payment: {
                  orderBy: { createdAt: 'asc' },
                },
              },
            },
          },
        });
      },
    );
  }

  async findPaymentByYookassaId(
    paymentId: string,
  ): Promise<PaymentWithRentalBasic | null> {
    return this.metricsService.trackDatabaseQuery(
      'payments',
      'find_payment_by_yookassa_id',
      'payment',
      async () => {
        this.logger.debug(`Поиск платежа по YooKassa ID: ${paymentId}`);
        return this.prisma.payment.findFirst({
          where: { paymentId },
          include: {
            RentalRecord: { 
              include: { 
                Coworking: true, 
                User: true 
              } 
            },
          },
        });
      },
    );
  }

  async updateReceiptId(paymentId: number, receiptId: string): Promise<void> {
    await this.metricsService.trackDatabaseQuery(
      'payments',
      'update_receipt_id',
      'payment',
      async () => {
        this.logger.debug(
          `Обновление receiptId для платежа: ${paymentId} -> ${receiptId}`,
        );
        await this.prisma.payment.update({
          where: { id: paymentId },
          data: { receiptId },
        });
      },
    );
  }

  async updatePaymentStatus(
    paymentId: number,
    paymentStatus: string,
  ): Promise<void> {
    await this.metricsService.trackDatabaseQuery(
      'payments',
      'update_payment_status',
      'payment',
      async () => {
        this.logger.debug(
          `Обновление статуса платежа: ${paymentId} -> ${paymentStatus}`,
        );
        await this.prisma.payment.update({
          where: { id: paymentId },
          data: { paymentStatus },
        });
      },
    );
  }

  async updateQRCodeData(
    paymentId: number,
    qrCodeData: string,
    accessCode: string,
  ): Promise<void> {
    await this.metricsService.trackDatabaseQuery(
      'payments',
      'update_qr_code_data',
      'payment',
      async () => {
        this.logger.debug(`Обновление QR-кода для платежа: ${paymentId}`);
        await this.prisma.payment.update({
          where: { id: paymentId },
          data: { qrCodeData, accessCode },
        });
      },
    );
  }

  async updateMetadata(paymentId: number, metadata: any): Promise<void> {
    await this.metricsService.trackDatabaseQuery(
      'payments',
      'update_metadata',
      'payment',
      async () => {
        this.logger.debug(`Обновление metadata для платежа: ${paymentId}`);
        await this.prisma.payment.update({
          where: { id: paymentId },
          data: {
            metadata: metadata ? JSON.parse(JSON.stringify(metadata)) : null,
          },
        });
      },
    );
  }

  async findUserPayment(
    paymentId: string,
    userId: string,
  ): Promise<PaymentWithUserRental | null> {
    return this.metricsService.trackDatabaseQuery(
      'payments',
      'find_user_payment',
      'payment',
      async () => {
        this.logger.debug(
          `Поиск платежа пользователя: ${paymentId}, userId: ${userId}`,
        );
        return this.prisma.payment.findFirst({
          where: { paymentId, RentalRecord: { userId } },
          include: {
            RentalRecord: {
              include: {
                User: true,
                Coworking: true,
                Payment: {
                  where: { paymentStatus: 'succeeded' },
                  orderBy: { createdAt: 'asc' },
                },
              },
            },
          },
        });
      },
    );
  }

  async createPaymentRecord(
    rentalId: number,
    paymentId: string,
    paymentStatus: string,
    amount: number,
    qrCodeData: string,
    accessCode: string,
    metadata?: any,
  ): Promise<Payment> {
    return this.metricsService.trackDatabaseQuery(
      'payments',
      'create_payment_record',
      'payment',
      async () => {
        this.logger.debug(
          `Создание записи платежа: rentalId=${rentalId}, paymentId=${paymentId}`,
        );
        return this.prisma.payment.create({
          data: {
            rentalRecordId: rentalId,
            paymentId,
            paymentStatus,
            amount,
            qrCodeData,
            accessCode,
            metadata: metadata
              ? JSON.parse(JSON.stringify(metadata))
              : undefined,
          },
        });
      },
    );
  }

  async findPaymentForReceipt(
    paymentId: string,
    userId: string,
  ): Promise<PaymentWithRentalBasic | null> {
    return this.metricsService.trackDatabaseQuery(
      'payments',
      'find_payment_for_receipt',
      'payment',
      async () => {
        this.logger.debug(
          `Поиск платежа для чека: paymentId=${paymentId}, userId=${userId}`,
        );
        return this.prisma.payment.findFirst({
          where: { paymentId, RentalRecord: { userId } },
          include: {
            RentalRecord: {
              include: {
                User: true,
                Coworking: true,
              },
            },
          },
        });
      },
    );
  }

  async findCoworkingIdByPayment(
    paymentId: string,
    userId: string,
  ): Promise<number | null> {
    return this.metricsService.trackDatabaseQuery(
      'payments',
      'find_coworking_id_by_payment',
      'payment',
      async () => {
        this.logger.debug(
          `Поиск coworkingId по платежу: paymentId=${paymentId}, userId=${userId}`,
        );
        const payment = await this.prisma.payment.findFirst({
          where: { paymentId, RentalRecord: { userId } },
          select: { RentalRecord: { select: { coworkingId: true } } },
        });
        return payment?.RentalRecord?.coworkingId ?? null;
      },
    );
  }

  async findPaymentWithDetails(
    paymentId: string,
    userId: string,
  ): Promise<PaymentWithRentalCoworking | null> {
    return this.metricsService.trackDatabaseQuery(
      'payments',
      'find_payment_with_details',
      'payment',
      async () => {
        this.logger.debug(
          `Поиск платежа с деталями: paymentId=${paymentId}, userId=${userId}`,
        );
        return this.prisma.payment.findFirst({
          where: { paymentId, RentalRecord: { userId } },
          include: { RentalRecord: { include: { Coworking: true } } },
        });
      },
    );
  }
}
