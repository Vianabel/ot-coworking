import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { CreatePaymentDto } from '../dto/payments.dto';
import { MetricsService } from '../metrics/metrics.service';
import { PinoLogger } from 'nestjs-pino';

@Injectable()
export class PaymentRepository {
  constructor(
    private readonly prisma: PrismaService,
    private readonly metricsService: MetricsService,
    private readonly logger: PinoLogger,
  ) {
    logger.setContext(PaymentRepository.name);
  }

  async findPaymentById(paymentId: string) {
    return this.metricsService.trackDatabaseQuery<any>(
      'payments',
      'find_payment_by_id',
      'payment',
      async () => {
        this.logger.debug(`Поиск платежа по ID: ${paymentId}`);
        return this.prisma.payment.findUnique({
          where: { paymentId },
          include: {
            RentalRecord: { include: { User: true, Coworking: true } },
          },
        });
      },
    );
  }

  async findPaymentByYookassaId(paymentId: string) {
    return this.metricsService.trackDatabaseQuery<any>(
      'payments',
      'find_payment_by_yookassa_id',
      'payment',
      async () => {
        this.logger.debug(`Поиск платежа по YooKassa ID: ${paymentId}`);
        return this.prisma.payment.findFirst({
          where: { paymentId },
          include: {
            RentalRecord: { include: { Coworking: true, User: true } },
          },
        });
      },
    );
  }

  async updateReceiptId(paymentId: number, receiptId: string) {
    return this.metricsService.trackDatabaseQuery<any>(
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

  async updatePaymentAndRentalStatus(
    paymentId: number,
    rentalRecordId: number,
    status: string,
  ) {
    return this.metricsService.trackDatabaseQuery<any>(
      'payments',
      'update_payment_and_rental_status',
      'payment',
      async () => {
        this.logger.debug(
          `Обновление статуса платежа и аренды: ${paymentId}, ${rentalRecordId} -> ${status}`,
        );
        await this.prisma.$transaction([
          this.prisma.payment.update({
            where: { id: paymentId },
            data: { paymentStatus: status },
          }),
          this.prisma.rentalRecord.update({
            where: { id: rentalRecordId },
            data: { status },
          }),
        ]);
      },
    );
  }

  async updatePaymentStatus(paymentId: number, paymentStatus: string) {
    return this.metricsService.trackDatabaseQuery<any>(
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
  ) {
    return this.metricsService.trackDatabaseQuery<any>(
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

  async updateRentalStatus(rentalId: number, status: string) {
    return this.metricsService.trackDatabaseQuery<any>(
      'payments',
      'update_rental_status',
      'rental_record',
      async () => {
        this.logger.debug(
          `Обновление статуса аренды: ${rentalId} -> ${status}`,
        );
        await this.prisma.rentalRecord.update({
          where: { id: rentalId },
          data: { status },
        });
      },
    );
  }

  async findUserPayment(paymentId: string, userId: string) {
    return this.metricsService.trackDatabaseQuery<any>(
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
            RentalRecord: { include: { User: true, Coworking: true } },
          },
        });
      },
    );
  }

  async findPendingRental(userId: string, coworkingId: number) {
    return this.metricsService.trackDatabaseQuery<any>(
      'payments',
      'find_pending_rental',
      'rental_record',
      async () => {
        this.logger.debug(
          `Поиск pending аренды: userId=${userId}, coworkingId=${coworkingId}`,
        );
        return this.prisma.rentalRecord.findFirst({
          where: { userId, coworkingId, status: 'pending' },
          include: { Payment: true },
        });
      },
    );
  }

  async deletePaymentAndRental(paymentId: number, rentalId: number) {
    return this.metricsService.trackDatabaseQuery<any>(
      'payments',
      'delete_payment_and_rental',
      'payment',
      async () => {
        this.logger.debug(
          `Удаление платежа и аренды: paymentId=${paymentId}, rentalId=${rentalId}`,
        );
        await this.prisma.$transaction([
          this.prisma.payment.delete({ where: { id: paymentId } }),
          this.prisma.rentalRecord.delete({ where: { id: rentalId } }),
        ]);
      },
    );
  }

  async createRentalRecord(
    userId: string,
    coworkingId: number,
    dto: CreatePaymentDto,
  ) {
    return this.metricsService.trackDatabaseQuery<any>(
      'payments',
      'create_rental_record',
      'rental_record',
      async () => {
        this.logger.debug(
          `Создание записи аренды: userId=${userId}, coworkingId=${coworkingId}`,
        );
        return this.prisma.rentalRecord.create({
          data: {
            userId,
            coworkingId,
            date_of_rent: new Date(dto.timeStart),
            time_start: dto.timeStart,
            time_end: dto.timeEnd,
            status: 'pending_payment',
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
  ) {
    return this.metricsService.trackDatabaseQuery<any>(
      'payments',
      'create_payment_record',
      'payment',
      async () => {
        this.logger.debug(
          `Создание записи платежа: rentalId=${rentalId}, paymentId=${paymentId}`,
        );
        await this.prisma.payment.create({
          data: {
            rentalRecordId: rentalId,
            paymentId,
            paymentStatus,
            amount,
            qrCodeData,
            accessCode,
          },
        });
      },
    );
  }

  async findUserPayments(userId: string, page: number, pageSize: number) {
    return this.metricsService.trackDatabaseQuery<any>(
      'payments',
      'find_user_payments',
      'payment',
      async () => {
        this.logger.debug(
          `Поиск платежей пользователя: userId=${userId}, page=${page}, pageSize=${pageSize}`,
        );
        return this.prisma.payment.findMany({
          where: { paymentStatus: 'succeeded', RentalRecord: { userId } },
          include: {
            RentalRecord: {
              include: { Coworking: { select: { name: true } } },
            },
          },
          skip: (page - 1) * pageSize,
          take: pageSize,
          orderBy: { createdAt: 'desc' },
        });
      },
    );
  }

  async findActiveRentals(coworkingId: number, start: Date, end: Date) {
    return this.metricsService.trackDatabaseQuery<any>(
      'payments',
      'find_active_rentals',
      'rental_record',
      async () => {
        this.logger.debug(
          `Поиск активных аренд: coworkingId=${coworkingId}, start=${start.toISOString()}, end=${end.toISOString()}`,
        );
        return this.prisma.rentalRecord.findMany({
          where: {
            coworkingId,
            status: { notIn: ['canceled', 'refunded', 'failed'] },
            date_of_rent: { gte: start, lte: end },
          },
          select: { time_start: true, time_end: true },
        });
      },
    );
  }

  async findPaymentForReceipt(paymentId: string, userId: string) {
    return this.metricsService.trackDatabaseQuery<any>(
      'payments',
      'find_payment_for_receipt',
      'payment',
      async () => {
        this.logger.debug(
          `Поиск платежа для чека: paymentId=${paymentId}, userId=${userId}`,
        );
        return this.prisma.payment.findFirst({
          where: { paymentId, RentalRecord: { userId } },
        });
      },
    );
  }

  async findCoworkingIdByPayment(paymentId: string, userId: string) {
    return this.metricsService.trackDatabaseQuery<number | null>(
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

  async findPaymentWithDetails(paymentId: string, userId: string) {
    return this.metricsService.trackDatabaseQuery<any>(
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

  async findRentalWithDetails(rentalId: number) {
    return this.metricsService.trackDatabaseQuery<any>(
      'payments',
      'find_rental_with_details',
      'rental_record',
      async () => {
        this.logger.debug(`Поиск аренды с деталями: rentalId=${rentalId}`);
        return this.prisma.rentalRecord.findUnique({
          where: { id: rentalId },
          include: { Coworking: true, Payment: true, User: true },
        });
      },
    );
  }

  async findActiveRentalsWithDetails() {
    return this.metricsService.trackDatabaseQuery<any>(
      'payments',
      'find_active_rentals_with_details',
      'rental_record',
      async () => {
        this.logger.debug('Поиск активных аренд с деталями');
        return this.prisma.rentalRecord.findMany({
          where: {
            status: 'completed',
            time_start: { lte: new Date() },
            time_end: { gte: new Date() },
          },
          include: { Coworking: true, User: true, Payment: true },
        });
      },
    );
  }

    async findActiveRentalsInRange(coworkingId: number, start: Date, end: Date) {
        return this.prisma.rentalRecord.findMany({
            where: {
                coworkingId,
                status: { in: ['completed', 'pending', 'pending_payment'] },
                OR: [
                    { time_start: { gte: start, lt: end } },
                    { time_end: { gt: start, lte: end } },
                    { time_start: { lte: start }, time_end: { gte: end } },
                ],
            },
            select: {
                time_start: true,
                time_end: true,
            },
        });
    }

  async countUserPayments(userId: string) {
    return this.metricsService.trackDatabaseQuery<number>(
      'payments',
      'count_user_payments',
      'payment',
      async () => {
        this.logger.debug(`Подсчёт платежей пользователя: userId=${userId}`);
        return this.prisma.payment.count({
          where: {
            paymentStatus: 'succeeded',
            RentalRecord: { userId },
          },
        });
      },
    );
  }
}
