import {
  Injectable,
  NotFoundException,
  InternalServerErrorException,
  Inject,
} from '@nestjs/common';
import { PaymentGateway } from '../gateways/payment-gateway.interface';
import { PaymentRepository } from '../repositories/payment.repository';
import { PinoLogger } from 'nestjs-pino';

@Injectable()
export class ReceiptService {
  constructor(
    @Inject('PAYMENT_GATEWAY') private readonly paymentGateway: PaymentGateway,
    private readonly paymentRepository: PaymentRepository,
    private readonly logger: PinoLogger,
  ) {
    this.logger.setContext(ReceiptService.name);
  }

  async createReceipt(
    paymentId: string,
    type: 'payment' | 'refund' = 'payment',
  ): Promise<{ id: string }> {
    this.logger.info('Создание чека', { paymentId, type });

    const payment = await this.paymentRepository.findPaymentById(paymentId);
    if (!payment) {
      this.logger.error('Платёж не найден', { paymentId });
      throw new NotFoundException('Платёж не найден');
    }

    const isMultiDay = payment.RentalRecord.isMultiDay || false;
    const metadata = payment.metadata as any;
    const paymentType = metadata?.type as string | undefined;

    let description = '';
    const coworkingName = payment.RentalRecord.Coworking.name;

    // Определяем тип платежа и формируем описание
    if (paymentType === 'extension') {
      description = `Продление аренды коворкинга "${coworkingName}"`;
    } else if (paymentType === 'merge') {
      description = `Объединение аренды коворкинга "${coworkingName}"`;
    } else if (paymentType === 'expand_backward') {
      description = `Расширение аренды коворкинга "${coworkingName}"`;
    } else if (isMultiDay) {
      description = `Аренда коворкинга "${coworkingName}"`;
    } else {
      description = `Аренда коворкинга "${coworkingName}"`;
    }

    const receiptPayload = {
      paymentId,
      type,
      customerEmail: payment.RentalRecord.User.email,
      items: [
        {
          description,
          amount: payment.amount,
        },
      ],
    };

    try {
      const receipt = await this.paymentGateway.createReceipt(receiptPayload);
      await this.paymentRepository.updateReceiptId(payment.id, receipt.id);
      this.logger.info('Чек успешно создан', {
        paymentId,
        receiptId: receipt.id,
      });
      return receipt;
    } catch (error) {
      this.logger.error('Ошибка создания чека', {
        paymentId,
        error: error.message,
      });
      throw error;
    }
  }

  async getReceipt(paymentId: string, userId: string): Promise<any> {
    this.logger.info('Получение чека', { paymentId, userId });

    const payment = await this.paymentRepository.findPaymentForReceipt(
      paymentId,
      userId,
    );
    if (!payment) {
      throw new NotFoundException('Платёж не найден');
    }
    if (!payment.receiptId) {
      throw new NotFoundException('Чек не найден');
    }

    try {
      const receipt = await this.paymentGateway.getReceipt(payment.receiptId);
      this.logger.info('Чек успешно получен', {
        paymentId,
        receiptId: payment.receiptId,
      });

      // Получаем время из metadata конкретного платежа
      const metadata = payment.metadata as any;
      let timeStart: Date;
      let timeEnd: Date;

      if (metadata?.type === 'extension') {
        // Для продления: показываем время изменения
        timeStart = metadata.originalTimeStart ? new Date(metadata.originalTimeStart) : payment.RentalRecord.time_start;
        timeEnd = metadata.newEndTime ? new Date(metadata.newEndTime) : payment.RentalRecord.time_end;
      } else if (metadata?.type === 'merge') {
        // Для объединения: показываем время изменения
        timeStart = metadata.newTimeStart ? new Date(metadata.newTimeStart) : payment.RentalRecord.time_start;
        timeEnd = metadata.newTimeEnd ? new Date(metadata.newTimeEnd) : payment.RentalRecord.time_end;
      } else if (metadata?.type === 'expand_backward') {
        // Для расширения назад: показываем время изменения
        timeStart = metadata.newStartTime ? new Date(metadata.newStartTime) : payment.RentalRecord.time_start;
        timeEnd = metadata.originalEndTime ? new Date(metadata.originalEndTime) : payment.RentalRecord.time_end;
      } else {
        // Для обычной аренды: показываем время аренды
        timeStart = payment.RentalRecord.time_start;
        timeEnd = payment.RentalRecord.time_end;
      }

      return {
        ...receipt,
        paymentNumber: payment.id,
        timeStart: timeStart.toISOString(),
        timeEnd: timeEnd.toISOString(),
        dateOfRent: payment.RentalRecord.date_of_rent.toISOString(),
      };
    } catch (error) {
      this.logger.error('Ошибка получения чека', {
        paymentId,
        error: error.message,
      });
      throw new InternalServerErrorException('Failed to fetch receipt');
    }
  }
}
