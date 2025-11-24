import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { CreatePaymentDto } from '../dto/payments.dto';
import { HttpService } from '@nestjs/axios';
import { lastValueFrom } from 'rxjs';
import * as crypto from 'crypto';
import { NotificationService } from './notifications.service';
import { PaymentRepository } from '../repositories/payment.repository';
import { CoworkingRepository } from '../repositories/coworking.repository';
import { UserRepository } from '../repositories/user.repository';

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);
  private readonly authString: string;

  constructor(
    private readonly httpService: HttpService,
    private readonly notificationService: NotificationService,
    private readonly paymentRepository: PaymentRepository,
    private readonly coworkingRepository: CoworkingRepository,
    private readonly userRepository: UserRepository,
  ) {
    this.authString = Buffer.from(
      `${process.env.YOOKASSA_SHOP_ID}:${process.env.YOOKASSA_SECRET_KEY}`,
    ).toString('base64');
  }

  private async makeYookassaRequest(
    url: string,
    data: any,
    idempotenceKey?: string,
  ) {
    const headers = {
      'Idempotence-Key': idempotenceKey || crypto.randomUUID(),
      Authorization: `Basic ${this.authString}`,
      'Content-Type': 'application/json',
    };

    return lastValueFrom(this.httpService.post(url, data, { headers }));
  }

  private generateAccessCode(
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

  private generateQRCodeData(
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

  private async createYookassaReceipt(
    paymentId: string,
    type: 'payment' | 'refund' = 'payment',
  ) {
    const payment = await this.paymentRepository.findPaymentById(paymentId);
    if (!payment) throw new NotFoundException('Платёж не найден');

    const receiptData = {
      type,
      payment_id: paymentId,
      customer: { email: payment.RentalRecord.User.email },
      items: [
        {
          description: `Аренда коворкинга "${payment.RentalRecord.Coworking.name}"`,
          quantity: 1,
          amount: {
            value: payment.amount.toFixed(2),
            currency: 'RUB',
          },
          vat_code: 1,
          payment_mode: 'full_payment',
          payment_subject: 'service',
        },
      ],
      settlements: [
        {
          type: 'cashless',
          amount: {
            value: payment.amount.toFixed(2),
            currency: 'RUB',
          },
        },
      ],
      send: true,
    };

    const response = await this.makeYookassaRequest(
      'https://api.yookassa.ru/v3/receipts',
      receiptData,
    );
    return response.data;
  }

  async handleWebhook(webhookData: any): Promise<void> {
    this.logger.log('Webhook received:', JSON.stringify(webhookData));

    try {
      const event = webhookData;

      if (event.event === 'refund.succeeded') {
        await this.handleRefundWebhook(event.object);
      } else {
        await this.handlePaymentWebhook(event.object);
      }
    } catch (error) {
      this.logger.error(`[WEBHOOK ERROR] ${error.message}`);
      throw new InternalServerErrorException('Internal error');
    }
  }

  private async handleRefundWebhook(refund: any) {
    const payment = await this.paymentRepository.findPaymentByYookassaId(
      refund.payment_id,
    );
    if (!payment) {
      this.logger.error(
        `[REFUND ERROR] Payment not found: ${refund.payment_id}`,
      );
      throw new NotFoundException('Платёж не найден');
    }

    try {
      const receipt = await this.createYookassaReceipt(
        refund.payment_id,
        'refund',
      );
      await this.paymentRepository.updateReceiptId(payment.id, receipt.id);
    } catch (receiptError) {
      this.logger.error('Refund receipt error:', receiptError);
    }

    await this.paymentRepository.updatePaymentAndRentalStatus(
      payment.id,
      payment.rentalRecordId,
      'refunded',
    );
  }

  private async handlePaymentWebhook(paymentObject: any) {
    const payment = await this.paymentRepository.findPaymentById(
      paymentObject.id,
    );
    if (!payment) {
      this.logger.error(
        `[PAYMENT ERROR] Payment not found: ${paymentObject.id}`,
      );
      throw new NotFoundException('Платёж не найден');
    }

    if (payment.paymentStatus !== paymentObject.status) {
      await this.paymentRepository.updatePaymentStatus(
        payment.id,
        paymentObject.status,
      );
    }

    await this.processPaymentStatus(payment, paymentObject.status);
  }

  private async processPaymentStatus(payment: any, status: string) {
    switch (status) {
      case 'succeeded':
        await this.handleSuccessfulPayment(payment);
        break;
      case 'canceled':
      case 'failed':
        await this.paymentRepository.updatePaymentAndRentalStatus(
          payment.id,
          payment.rentalRecordId,
          status,
        );
        break;
    }
  }

  private async handleSuccessfulPayment(payment: any) {
    if (!payment.qrCodeData || !payment.accessCode) {
      const accessCode = this.generateAccessCode(
        payment.paymentId,
        payment.rentalRecordId,
        payment.RentalRecord.time_start,
        payment.RentalRecord.time_end,
      );

      const qrCodeData = this.generateQRCodeData(
        payment.paymentId,
        payment.rentalRecordId,
        payment.RentalRecord.coworkingId,
        payment.RentalRecord.userId,
        accessCode,
        payment.RentalRecord.time_start,
        payment.RentalRecord.time_end,
      );

      await this.paymentRepository.updateQRCodeData(
        payment.id,
        qrCodeData,
        accessCode,
      );
    }

    try {
      const receipt = await this.createYookassaReceipt(payment.paymentId);
      await this.paymentRepository.updateReceiptId(payment.id, receipt.id);
    } catch (receiptError) {
      this.logger.error('Receipt error:', receiptError);
    }

    if (
      payment.RentalRecord?.id &&
      payment.RentalRecord.status !== 'completed'
    ) {
      await this.paymentRepository.updateRentalStatus(
        payment.RentalRecord.id,
        'completed',
      );
    }

    await this.sendImmediateNotificationIfNeeded(payment.RentalRecord);
  }

  private async sendImmediateNotificationIfNeeded(rentalRecord: any) {
    const rentalStart = new Date(rentalRecord.time_start);
    const now = new Date();
    const oneHourFromNow = new Date(now.getTime() + 60 * 60 * 1000);

    if (rentalStart <= oneHourFromNow) {
      this.notificationService
        .sendImmediateStartNotification(rentalRecord.id)
        .catch((error) =>
          this.logger.error('Immediate notification failed:', error),
        );
    }
  }

  async cancelPayment(userId: string, paymentId: string) {
    const payment = await this.paymentRepository.findUserPayment(
      paymentId,
      userId,
    );
    if (!payment) throw new NotFoundException('Платёж не найден');

    this.validateCancellationTime(payment.RentalRecord.date_of_rent);

    const refundPayload = {
      amount: { value: payment.amount.toFixed(2), currency: 'RUB' },
      payment_id: payment.paymentId,
      receipt: {
        customer: { email: payment.RentalRecord.User.email },
        items: [
          {
            description: `Возврат за аренду коворкинга ${payment.RentalRecord.Coworking.name}`,
            quantity: 1,
            amount: { value: payment.amount.toFixed(2), currency: 'RUB' },
            vat_code: 1,
            payment_subject: 'service',
            payment_mode: 'full_payment',
            payment_subject_industry_details: [],
          },
        ],
      },
    };

    await this.makeYookassaRequest(
      'https://api.yookassa.ru/v3/refunds',
      refundPayload,
    );

    await this.paymentRepository.updatePaymentAndRentalStatus(
      payment.id,
      payment.rentalRecordId,
      'canceled',
    );

    try {
      const receipt = await this.createYookassaReceipt(paymentId, 'refund');
      await this.paymentRepository.updateReceiptId(payment.id, receipt.id);
    } catch (error) {
      this.logger.error('Ошибка создания чека возврата:', error);
    }

    return { message: 'Payment canceled' };
  }

  private validateCancellationTime(rentalDate: Date) {
    const rentalDateOnly = new Date(
      rentalDate.getFullYear(),
      rentalDate.getMonth(),
      rentalDate.getDate(),
    );
    const todayOnly = new Date(
      new Date().getFullYear(),
      new Date().getMonth(),
      new Date().getDate(),
    );

    if (rentalDateOnly <= todayOnly) {
      throw new BadRequestException(
        'Время отмены аренды истекло (можно отменить только до дня аренды)',
      );
    }
  }

  async createPayment(
    userId: string,
    dto: CreatePaymentDto,
    coworkingId: number,
  ) {
    try {
      await this.cleanupPendingPayment(userId, coworkingId);

      const [coworking, user] = await Promise.all([
        this.coworkingRepository.getCoworkingByIdWithPicture(coworkingId),
        this.userRepository.getUserById(userId),
      ]);

      this.validateUserAndCoworking(coworking, user);

      if (!coworking) {
        throw new NotFoundException('Коворкинг не найден');
      }

      if (!user) {
        throw new NotFoundException('Пользователь не найден');
      }

      const amount = this.calculatePaymentAmount(
        coworking.price,
        dto.timeStart,
        dto.timeEnd,
      );

      const paymentPayload = this.buildPaymentPayload(
        amount,
        coworking.name,
        user.email,
      );
      const paymentResponse = await this.makeYookassaRequest(
        'https://api.yookassa.ru/v3/payments',
        paymentPayload,
      );

      const paymentData = paymentResponse.data;
      const rentalRecord = await this.paymentRepository.createRentalRecord(
        userId,
        coworkingId,
        dto,
      );

      const accessCode = this.generateAccessCode(
        paymentData.id,
        rentalRecord.id,
        dto.timeStart,
        dto.timeEnd,
      );

      const qrCodeData = this.generateQRCodeData(
        paymentData.id,
        rentalRecord.id,
        coworkingId,
        userId,
        accessCode,
        dto.timeStart,
        dto.timeEnd,
      );

      await this.paymentRepository.createPaymentRecord(
        rentalRecord.id,
        paymentData.id,
        paymentData.status,
        amount,
        qrCodeData,
        accessCode,
      );

      if (paymentData.status === 'succeeded') {
        await this.createYookassaReceipt(paymentData.id);
      }

      await this.sendImmediateNotificationIfNeeded(rentalRecord);

      return {
        confirmationUrl: paymentData.confirmation.confirmation_url,
        paymentId: paymentData.id,
      };
    } catch (error) {
      this.logger.error('Ошибка создания платежа:', error);
      throw new InternalServerErrorException({
        error: 'Ошибка создания платежа',
        details: error.response?.data || error.message,
      });
    }
  }

  private async cleanupPendingPayment(userId: string, coworkingId: number) {
    const existingRental = await this.paymentRepository.findPendingRental(
      userId,
      coworkingId,
    );

    if (existingRental?.Payment) {
      try {
        const paymentResponse = await lastValueFrom(
          this.httpService.get(
            `https://api.yookassa.ru/v3/payments/${existingRental.Payment.paymentId}`,
            { headers: { Authorization: `Basic ${this.authString}` } },
          ),
        );

        if (paymentResponse.data.status === 'pending') {
          await this.cancelYookassaPayment(existingRental.Payment.paymentId);
        }
      } catch (error) {
        this.logger.error('Ошибка отмены платежа:', error);
      }

      await this.paymentRepository.deletePaymentAndRental(
        existingRental.Payment.id,
        existingRental.id,
      );
    }
  }

  private async cancelYookassaPayment(paymentId: string) {
    try {
      await lastValueFrom(
        this.httpService.post(
          `https://api.yookassa.ru/v3/payments/${paymentId}/cancel`,
          null,
          {
            headers: {
              'Idempotence-Key': crypto.randomUUID(),
              Authorization: `Basic ${this.authString}`,
              'Content-Type': 'application/json',
            },
          },
        ),
      );
    } catch (error) {
      this.logger.error(
        'Ошибка отмены платежа:',
        error.response?.data || error.message,
      );
      throw new InternalServerErrorException('Не удалось отменить платеж');
    }
  }

  private validateUserAndCoworking(coworking: any, user: any) {
    if (!coworking || !user) {
      throw new NotFoundException(
        'Данные коворкинга или пользователя не найдены',
      );
    }

    if (coworking.status !== true) {
      throw new ForbiddenException('Коворкинг закрыт на текущий момент');
    }

    if (!user.isActivated) {
      throw new UnauthorizedException('Почта не активирована');
    }

    if (!user.email) {
      throw new BadRequestException('Укажите email для совершения аренды');
    }
  }

  private calculatePaymentAmount(
    price: number,
    timeStart: Date,
    timeEnd: Date,
  ): number {
    const durationHours =
      (new Date(timeEnd).getTime() - new Date(timeStart).getTime()) / 3_600_000;
    return parseFloat((durationHours * price).toFixed(2));
  }

  private buildPaymentPayload(
    amount: number,
    coworkingName: string,
    email: string,
  ) {
    return {
      amount: { value: amount.toFixed(2), currency: 'RUB' },
      capture: true,
      confirmation: {
        type: 'redirect',
        return_url: 'http://localhost:5173/coworkings',
      },
      description: `Аренда коворкинга ${coworkingName}`,
      receipt: {
        customer: { email },
        items: [
          {
            description: `Аренда "${coworkingName}"`,
            quantity: 1,
            amount: { value: amount.toFixed(2), currency: 'RUB' },
            vat_code: 1,
            payment_subject: 'service',
          },
        ],
      },
    };
  }

  async getUserPayments(
    userId: string,
    page: number = 1,
    pageSize: number = 12,
  ) {
    const user = await this.userRepository.getUserById(userId);
    if (!user) throw new NotFoundException('Пользователь не найден');

    const payments = await this.paymentRepository.findUserPayments(
      userId,
      page,
      pageSize,
    );

    return payments.map((payment) => ({
      coworkingName: payment.RentalRecord.Coworking.name,
      dateOfRent: payment.RentalRecord.date_of_rent,
      timeStart: payment.RentalRecord.time_start,
      timeEnd: payment.RentalRecord.time_end,
      amount: payment.amount,
      paymentId: payment.paymentId,
    }));
  }

  async checkAvailability(coworkingId: number, start: Date, end: Date) {
    const coworking =
      await this.coworkingRepository.getCoworkingByIdTime(coworkingId);
    if (!coworking) throw new NotFoundException('Коворкинг не найден');

    const workStart = new Date(coworking.openingTime).getUTCHours() + 3;
    const workEnd = new Date(coworking.closingTime).getUTCHours() + 3;

    const rentals = await this.paymentRepository.findActiveRentals(
      coworkingId,
      start,
      end,
    );
    const busySlots = rentals.map((rental) => ({
      start: new Date(rental.time_start).getUTCHours() + 3,
      end: new Date(rental.time_end).getUTCHours() + 3,
    }));

    const availableSlots = this.calculateAvailableSlots(
      workStart,
      workEnd,
      busySlots,
    );

    return {
      availableSlots,
      workHours: { open: workStart, close: workEnd },
    };
  }

  private calculateAvailableSlots(
    workStart: number,
    workEnd: number,
    busySlots: Array<{ start: number; end: number }>,
  ) {
    const freeSlots: Array<{ startHour: number; endHour: number }> = [];
    let currentStart = workStart;

    [...busySlots]
      .sort((a, b) => a.start - b.start)
      .forEach((slot) => {
        if (currentStart < slot.start) {
          freeSlots.push({ startHour: currentStart, endHour: slot.start });
        }
        currentStart = Math.max(currentStart, slot.end);
      });

    if (currentStart < workEnd) {
      freeSlots.push({ startHour: currentStart, endHour: workEnd });
    }

    return freeSlots;
  }

  async getReceipt(paymentId: string, userId: string) {
    const payment = await this.paymentRepository.findPaymentForReceipt(
      paymentId,
      userId,
    );
    if (!payment) throw new NotFoundException('Платёж не найден');
    if (!payment.receiptId) throw new NotFoundException('Чек не найден');

    try {
      const response = await lastValueFrom(
        this.httpService.get(
          `https://api.yookassa.ru/v3/receipts/${payment.receiptId}`,
          {
            headers: { Authorization: `Basic ${this.authString}` },
          },
        ),
      );
      return { ...response.data, paymentNumber: payment.id };
    } catch (error) {
      throw new InternalServerErrorException(
        'Failed to fetch receipt from YooKassa',
      );
    }
  }

  async getCoworkingByPayment(paymentId: string, userId: string) {
    const coworkingId = await this.paymentRepository.findCoworkingIdByPayment(
      paymentId,
      userId,
    );
    if (!coworkingId) throw new NotFoundException('Коворкинг не найден');
    return coworkingId;
  }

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
}
