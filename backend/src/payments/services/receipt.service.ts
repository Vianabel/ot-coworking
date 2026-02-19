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
    const timeStart = new Date(payment.RentalRecord.time_start);
    const timeEnd = new Date(payment.RentalRecord.time_end);
    
    let description = `Аренда коворкинга "${payment.RentalRecord.Coworking.name}"`;
    
    if (isMultiDay) {
      const daysCount = Math.ceil((timeEnd.getTime() - timeStart.getTime()) / (1000 * 60 * 60 * 24)) + 1;
      description += ` на ${daysCount} дн. (${timeStart.toLocaleDateString('ru-RU')} - ${timeEnd.toLocaleDateString('ru-RU')})`;
    } else {
      description += ` ${timeStart.toLocaleDateString('ru-RU')} (${timeStart.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })} - ${timeEnd.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })})`;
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
      return {
        ...receipt,
        paymentNumber: payment.id,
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
