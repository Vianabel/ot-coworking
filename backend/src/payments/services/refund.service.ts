import { Injectable, BadRequestException, NotFoundException, Inject } from '@nestjs/common';
import { PaymentGateway } from '../gateways/payment-gateway.interface';
import { PaymentRepository } from '../repositories/payment.repository';
import { RentalRepository } from '../repositories/rental.repository';
import { PinoLogger } from 'nestjs-pino';

interface RefundCalculation {
  refundAmount: number;
  refundPercentage: number;
  cancellationFee: number;
  reason: string;
}

@Injectable()
export class RefundService {
  constructor(
    @Inject('PAYMENT_GATEWAY') private readonly paymentGateway: PaymentGateway,
    private readonly paymentRepository: PaymentRepository,
    private readonly rentalRepository: RentalRepository,
    private readonly logger: PinoLogger,
  ) {
    this.logger.setContext(RefundService.name);
  }

  /**
   * Расчёт суммы возврата на основе правил:
   * - За 2+ дня до начала: 100% возврат
   * - За 1 день до начала: 90% возврат (комиссия 10%)
   * - В день начала или позже: 0% возврат
   * 
   * Для мульти-дневной аренды:
   * - Возврат пропорционален неиспользованным дням
   */
  calculateRefund(
    rental: any,
    cancellationDate: Date,
  ): RefundCalculation {
    const now = new Date();
    const rentalStart = new Date(rental.time_start);
    const rentalEnd = new Date(rental.time_end);

    this.logger.info('Расчёт возврата', {
      rentalId: rental.id,
      cancellationDate,
      rentalStart,
      rentalEnd,
    });

    const isMultiDay = rental.isMultiDay || false;
    const originalAmount = rental.originalAmount || rental.Payment?.reduce((sum: number, p: any) => sum + p.amount, 0) || 0;

    if (!isMultiDay) {
      return this.calculateSingleDayRefund(rental, cancellationDate, originalAmount);
    }

    return this.calculateMultiDayRefund(rental, cancellationDate, originalAmount);
  }

  private calculateSingleDayRefund(
    rental: any,
    cancellationDate: Date,
    originalAmount: number,
  ): RefundCalculation {
    const rentalStart = new Date(rental.time_start);
    
    const diffTime = rentalStart.getTime() - cancellationDate.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    this.logger.debug('Расчёт возврата для одного дня', {
      diffDays,
      rentalStart,
      cancellationDate,
    });

    let refundPercentage: number;
    let reason: string;

    if (diffDays >= 2) {
      refundPercentage = 100;
      reason = 'Возврат за 2+ дня до начала аренды';
    } else if (diffDays >= 1) {
      refundPercentage = 90;
      reason = 'Возврат за 1 день до начала аренды (комиссия 10%)';
    } else {
      refundPercentage = 0;
      reason = 'Отмена в день начала или позже — возврат невозможен';
    }

    const refundAmount = parseFloat((originalAmount * (refundPercentage / 100)).toFixed(2));
    const cancellationFee = parseFloat((originalAmount - refundAmount).toFixed(2));

    return { refundAmount, refundPercentage, cancellationFee, reason };
  }

  private calculateMultiDayRefund(
    rental: any,
    cancellationDate: Date,
    originalAmount: number,
  ): RefundCalculation {
    const rentalStart = new Date(rental.time_start);
    const rentalEnd = new Date(rental.time_end);

    const totalHours = (rentalEnd.getTime() - rentalStart.getTime()) / (1000 * 60 * 60);
    const totalDays = Math.ceil(totalHours / 24);

    this.logger.debug('Расчёт возврата для мульти-дневной аренды', {
      totalDays,
      totalHours,
      rentalStart,
      rentalEnd,
    });

    const diffTime = rentalStart.getTime() - cancellationDate.getTime();
    const diffDaysToStart = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    let refundPercentage: number;
    let reason: string;

    if (diffDaysToStart >= 2) {
      refundPercentage = 100;
      reason = 'Возврат за 2+ дня до начала аренды';
    } else if (diffDaysToStart >= 1) {
      refundPercentage = 90;
      reason = 'Возврат за 1 день до начала аренды (комиссия 10%)';
    } else {
      refundPercentage = 0;
      reason = 'Отмена в день начала или позже — возврат невозможен';
    }

    const refundAmount = parseFloat((originalAmount * (refundPercentage / 100)).toFixed(2));
    const cancellationFee = parseFloat((originalAmount - refundAmount).toFixed(2));

    this.logger.info('Результат расчёта возврата', {
      refundAmount,
      refundPercentage,
      cancellationFee,
      reason,
    });

    return { refundAmount, refundPercentage, cancellationFee, reason };
  }

  /**
   * Обработка частичного возврата для мульти-дневной аренды
   */
  async processPartialRefund(
    userId: string,
    paymentId: string,
    cancellationDate: Date,
  ): Promise<{
    refundId: string;
    refundAmount: number;
    refundPercentage: number;
    cancellationFee: number;
    reason: string;
  }> {
    this.logger.info('Обработка частичного возврата', {
      userId,
      paymentId,
      cancellationDate,
    });

    const payment = await this.paymentRepository.findUserPayment(paymentId, userId);
    if (!payment) {
      throw new NotFoundException('Платёж не найден');
    }

    const rental = payment.RentalRecord;

    if (!rental.isMultiDay) {
      throw new BadRequestException('Частичный возврат доступен только для мульти-дневной аренды');
    }

    if (['canceled', 'refunded'].includes(rental.status)) {
      throw new BadRequestException('Нельзя вернуть отменённую или уже возвращённую аренду');
    }

    const { refundAmount, refundPercentage, cancellationFee, reason } = this.calculateRefund(rental, cancellationDate);

    if (refundAmount <= 0) {
      return {
        refundId: '',
        refundAmount: 0,
        refundPercentage: 0,
        cancellationFee,
        reason,
      };
    }

    const succeededPayments = rental.Payment.filter((p: any) => p.paymentStatus === 'succeeded');
    
    if (succeededPayments.length === 0) {
      throw new BadRequestException('Нет успешных платежей для возврата');
    }

    const primaryPayment = succeededPayments[0];

    try {
      const refundResponse = await this.paymentGateway.createRefund({
        paymentId: primaryPayment.paymentId,
        amount: refundAmount,
        customerEmail: rental.User.email,
        description: `Частичный возврат за аренду коворкинга ${rental.Coworking.name}. ${reason}`,
      });

      await this.paymentRepository.updatePaymentStatus(primaryPayment.id, 'refunded');

      await this.rentalRepository.updateStatus(rental.id, 'refunded');

      this.logger.info('Частичный возврат успешно обработан', {
        rentalId: rental.id,
        refundId: refundResponse.id,
        refundAmount,
      });

      return {
        refundId: refundResponse.id,
        refundAmount,
        refundPercentage,
        cancellationFee,
        reason,
      };
    } catch (error) {
      this.logger.error('Ошибка выполнения частичного возврата', {
        paymentId: primaryPayment.paymentId,
        error: error.message,
      });
      throw error;
    }
  }

  /**
   * Обработка полного возврата (для существующего cancelPayment)
   */
  async processFullRefund(
    userId: string,
    paymentId: string,
  ): Promise<{ message: string }> {
    this.logger.info('Обработка полного возврата', {
      userId,
      paymentId,
    });

    const payment = await this.paymentRepository.findUserPayment(paymentId, userId);
    if (!payment) {
      throw new NotFoundException('Платёж не найден');
    }

    const rental = payment.RentalRecord;
    
    const cancellationDate = new Date();
    const { refundAmount, reason } = this.calculateRefund(rental, cancellationDate);

    const succeededPayments = rental.Payment.filter(
      (p: any) => p.paymentStatus === 'succeeded',
    );

    for (const p of succeededPayments) {
      try {
        const refundAmountForPayment = p.amount;
        
        await this.paymentGateway.createRefund({
          paymentId: p.paymentId,
          amount: refundAmountForPayment,
          customerEmail: rental.User.email,
          description: `Возврат за аренду коворкинга ${rental.Coworking.name}. ${reason}`,
        });

        await this.paymentRepository.updatePaymentStatus(p.id, 'refunded');
      } catch (refundError) {
        this.logger.error('Ошибка выполнения возврата', {
          paymentId: p.paymentId,
          error: refundError.message,
        });
      }
    }

    await this.rentalRepository.updateStatus(rental.id, 'canceled');

    return { message: 'Rental canceled successfully' };
  }
}
