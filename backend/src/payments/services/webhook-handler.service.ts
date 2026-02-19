import { Injectable, NotFoundException } from '@nestjs/common';
import { PaymentRepository } from '../repositories/payment.repository';
import { RentalRepository } from '../repositories/rental.repository';
import { PaymentOrchestratorService } from './payment-orchestrator.service';
import { ReceiptService } from './receipt.service';
import { GoogleCalendarIntegrationService } from './google-calendar-integration.service';
import { PinoLogger } from 'nestjs-pino';

@Injectable()
export class WebhookHandlerService {
  constructor(
    private readonly paymentRepository: PaymentRepository,
    private readonly rentalRepository: RentalRepository,
    private readonly paymentOrchestrator: PaymentOrchestratorService,
    private readonly receiptService: ReceiptService,
    private readonly googleCalendarIntegration: GoogleCalendarIntegrationService,
    private readonly logger: PinoLogger,
  ) {
    this.logger.setContext(WebhookHandlerService.name);
  }

  async handleWebhook(webhookData: any): Promise<void> {
    const event = webhookData;
    this.logger.info('Обработка вебхука', {
      event: event.event,
      objectId: event.object?.id,
    });

    if (event.event === 'refund.succeeded') {
      this.logger.info('Вебхук возврата средств', {
        refundId: event.object?.id,
      });
      await this.handleRefundWebhook(event.object);
    } else if (event.event === 'payment.succeeded') {
      this.logger.info('Вебхук успешного платежа', {
        paymentId: event.object?.id,
      });
      await this.handlePaymentWebhook(event.object);
    } else {
      this.logger.warn('Неизвестный тип вебхука', {
        event: event.event,
      });
    }
  }

  private async handleRefundWebhook(refund: any): Promise<void> {
    this.logger.info('Обработка возврата средств', {
      refundId: refund.id,
      paymentId: refund.payment_id,
    });

    const payment = await this.paymentRepository.findPaymentByYookassaId(
      refund.payment_id,
    );
    if (!payment) {
      this.logger.error('Платёж не найден', { paymentId: refund.payment_id });
      throw new NotFoundException('Платёж не найден');
    }

    try {
      const receipt = await this.receiptService.createReceipt(
        refund.payment_id,
        'refund',
      );
      await this.paymentRepository.updateReceiptId(payment.id, receipt.id);
    } catch (receiptError) {
      this.logger.error('Ошибка создания чека возврата', {
        paymentId: payment.id,
        error: receiptError.message,
      });
    }

    await this.paymentRepository.updatePaymentStatus(payment.id, 'refunded');

    const rental = await this.rentalRepository.findById(payment.rentalRecordId);
    if (!rental) return;

    const hasSucceededPayments = rental.Payment.some(
      (p) => p.paymentStatus === 'succeeded',
    );
    if (!hasSucceededPayments) {
      await this.rentalRepository.updateStatus(rental.id, 'refunded');
      await this.googleCalendarIntegration.findAndDeleteEvent(
        rental.id,
        rental.userId,
      );
    }
  }

  private async handlePaymentWebhook(paymentObject: any): Promise<void> {
    this.logger.info('Обработка платежа из вебхука', {
      paymentId: paymentObject.id,
      status: paymentObject.status,
    });

    const payment = await this.paymentRepository.findPaymentById(
      paymentObject.id,
    );
    if (!payment) {
      this.logger.error('Платёж не найден', { paymentId: paymentObject.id });
      throw new NotFoundException('Платёж не найден');
    }

    if (payment.paymentStatus !== paymentObject.status) {
      await this.paymentRepository.updatePaymentStatus(
        payment.id,
        paymentObject.status,
      );
    }

    await this.paymentOrchestrator.processPaymentStatus(
      payment,
      paymentObject.status,
    );
  }
}
