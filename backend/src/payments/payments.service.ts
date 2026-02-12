import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { CACHE_MANAGER, Cache } from '@nestjs/cache-manager';
import { CreatePaymentDto } from '../dto/payments.dto';
import { HttpService } from '@nestjs/axios';
import { lastValueFrom } from 'rxjs';
import * as crypto from 'crypto';
import { NotificationService } from './notifications/notifications.service';
import { PaymentRepository } from './payment.repository';
import { CoworkingRepository } from '../coworkings/coworking.repository';
import { UserRepository } from '../repositories/user.repository';
import { QrCodeService } from '../qr-codes/qr-code.service';
import { PinoLogger } from 'nestjs-pino';
import { MetricsService } from '../metrics/metrics.service';
import { GoogleCalendarService } from '../google-calendar/google-calendar.service';
import { GoogleCalendarEventRepository } from '../google-calendar/google-calendar-event.repository';

@Injectable()
export class PaymentsService {
  private readonly authString: string;

  constructor(
    private readonly httpService: HttpService,
    private readonly notificationService: NotificationService,
    private readonly paymentRepository: PaymentRepository,
    private readonly coworkingRepository: CoworkingRepository,
    private readonly userRepository: UserRepository,
    private readonly qrCodeService: QrCodeService,
    private readonly logger: PinoLogger,
    private readonly metricsService: MetricsService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
    private readonly googleCalendarService: GoogleCalendarService,
    private readonly googleCalendarEventRepo: GoogleCalendarEventRepository,
  ) {
    this.logger.setContext(PaymentsService.name);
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

    this.logger.debug('Отправка запроса в YooKassa', {
      url,
      idempotenceKey: idempotenceKey || 'сгенерирован',
    });

    return lastValueFrom(this.httpService.post(url, data, { headers }));
  }

  private async createYookassaReceipt(
    paymentId: string,
    type: 'payment' | 'refund' = 'payment',
  ) {
    this.logger.info('Создание чека', {
      paymentId,
      type,
    });

    const payment = await this.paymentRepository.findPaymentById(paymentId);
    if (!payment) {
      this.logger.error('Платёж не найден', { paymentId });
      throw new NotFoundException('Платёж не найден');
    }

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

    try {
      const response = await this.makeYookassaRequest(
        'https://api.yookassa.ru/v3/receipts',
        receiptData,
      );
      this.logger.info('Чек успешно создан', {
        paymentId,
        receiptId: response.data.id,
      });
      return response.data;
    } catch (error) {
      this.logger.error('Ошибка создания чека', {
        paymentId,
        error: error.message,
      });
      throw error;
    }
  }

  async handleWebhook(
    webhookData: any,
    userRole: string = 'system',
  ): Promise<void> {
    return this.metricsService.trackOperation<void>(
      'payments',
      'handle_webhook',
      userRole,
      async () => {
        const startTime = Date.now();
        this.logger.info('Обработка вебхука', {
          event: webhookData.event,
          objectId: webhookData.object?.id,
          userRole,
        });

        try {
          const event = webhookData;

          if (event.event === 'refund.succeeded') {
            await this.handleRefundWebhook(event.object);
          } else {
            await this.handlePaymentWebhook(event.object);
          }

          const duration = Date.now() - startTime;
          this.logger.info('Вебхук успешно обработан', {
            duration,
            event: event.event,
            userRole,
          });
        } catch (error) {
          const duration = Date.now() - startTime;
          this.logger.error('Ошибка обработки вебхука', {
            duration,
            error: error.message,
            stack: error.stack,
            userRole,
          });
          throw new InternalServerErrorException('Internal error');
        }
      },
    );
  }

  private async handleRefundWebhook(refund: any) {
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
      const receipt = await this.createYookassaReceipt(
        refund.payment_id,
        'refund',
      );
      await this.paymentRepository.updateReceiptId(payment.id, receipt.id);
      this.logger.info('Чек возврата создан', {
        paymentId: payment.id,
        receiptId: receipt.id,
      });
    } catch (receiptError) {
      this.logger.error('Ошибка создания чека возврата', {
        paymentId: payment.id,
        error: receiptError.message,
      });
    }

    await this.paymentRepository.updatePaymentAndRentalStatus(
      payment.id,
      payment.rentalRecordId,
      'refunded',
    );

    this.logger.info('Статус платежа обновлен на refunded', {
      paymentId: payment.id,
    });
  }

  private async handlePaymentWebhook(paymentObject: any) {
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
      this.logger.debug('Статус платежа обновлен', {
        paymentId: payment.id,
        oldStatus: payment.paymentStatus,
        newStatus: paymentObject.status,
      });
    }

    await this.processPaymentStatus(payment, paymentObject.status);
  }

  private async processPaymentStatus(payment: any, status: string) {
    this.logger.debug('Обработка статуса платежа', {
      paymentId: payment.id,
      status,
    });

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
        this.logger.info('Статус платежа и аренды обновлен', {
          paymentId: payment.id,
          status,
        });
        break;
    }
  }

  private async handleSuccessfulPayment(payment: any) {
    this.logger.info('Обработка успешного платежа', {
      paymentId: payment.id,
    });

    if (!payment.qrCodeData || !payment.accessCode) {
      this.logger.debug('Генерация QR-кода для успешного платежа', {
        paymentId: payment.id,
      });

      const accessCode = this.qrCodeService.generateAccessCode(
        payment.paymentId,
        payment.rentalRecordId,
        payment.RentalRecord.time_start,
        payment.RentalRecord.time_end,
      );

      const qrCodeData = this.qrCodeService.generateQRCodeData(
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

      this.logger.info('QR-код сгенерирован и сохранен', {
        paymentId: payment.id,
      });
    }

    try {
      const receipt = await this.createYookassaReceipt(payment.paymentId);
      await this.paymentRepository.updateReceiptId(payment.id, receipt.id);
      this.logger.info('Чек создан', {
        paymentId: payment.id,
        receiptId: receipt.id,
      });
    } catch (receiptError) {
      this.logger.error('Ошибка создания чека', {
        paymentId: payment.id,
        error: receiptError.message,
      });
    }

    if (
      payment.RentalRecord?.id &&
      payment.RentalRecord.status !== 'completed'
    ) {
      await this.paymentRepository.updateRentalStatus(
        payment.RentalRecord.id,
        'completed',
      );
      this.logger.debug('Статус аренды обновлен на completed', {
        rentalId: payment.RentalRecord.id,
      });

      try {
        const rental = payment.RentalRecord;
        const eventId = await this.googleCalendarService.createEvent(
          rental.userId,
          rental,
        );
        if (eventId) {
          await this.googleCalendarEventRepo.create({
            userId: rental.userId,
            rentalRecordId: rental.id,
            googleEventId: eventId,
          });
          this.logger.info('Событие Google Calendar создано', {
            rentalId: rental.id,
            eventId,
          });
        }
      } catch (error) {
        this.logger.error('Ошибка при создании события в Google Calendar', {
          rentalId: payment.RentalRecord.id,
          error: error.message,
        });
      }
    }

    await this.sendImmediateNotificationIfNeeded(payment.RentalRecord);
  }

  private async sendImmediateNotificationIfNeeded(rentalRecord: any) {
    if (!rentalRecord) {
      this.logger.warn('Запись аренды не найдена для отправки уведомления');
      return;
    }

    const rentalStart = new Date(rentalRecord.time_start);
    const now = new Date();
    const oneHourFromNow = new Date(now.getTime() + 60 * 60 * 1000);

    if (rentalStart <= oneHourFromNow) {
      this.logger.info('Отправка немедленного уведомления', {
        rentalId: rentalRecord.id,
      });
      this.notificationService
        .sendImmediateStartNotification(rentalRecord.id)
        .catch((error) => {
          this.logger.error('Ошибка отправки уведомления', {
            rentalId: rentalRecord.id,
            error: error.message,
          });
        });
    }
  }

  async cancelPayment(
    userId: string,
    paymentId: string,
    userRole: string = 'anonymous',
  ) {
    return this.metricsService.trackOperation<any>(
      'payments',
      'cancel_payment',
      userRole,
      async () => {
        const startTime = Date.now();
        this.logger.info('Отмена платежа', {
          userId,
          paymentId,
          userRole,
        });

        try {
          const payment = await this.paymentRepository.findUserPayment(
            paymentId,
            userId,
          );

          if (!payment) {
            this.logger.error('Платёж не найден', {
              paymentId,
              userId,
              userRole,
            });
            throw new NotFoundException('Платёж не найден');
          }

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
            const calendarEvent =
              await this.googleCalendarEventRepo.findByRentalRecordId(
                payment.rentalRecordId,
              );
            if (calendarEvent) {
              await this.googleCalendarService.deleteEvent(
                payment.RentalRecord.userId,
                calendarEvent.googleEventId,
              );
              await this.googleCalendarEventRepo.deleteByRentalRecordId(
                payment.rentalRecordId,
              );
              this.logger.info('Событие Google Calendar удалено', {
                rentalId: payment.rentalRecordId,
                eventId: calendarEvent.googleEventId,
              });
            }
          } catch (error) {
            this.logger.error(
              'Ошибка при удалении события из Google Calendar',
              {
                rentalId: payment.rentalRecordId,
                error: error.message,
              },
            );
          }

          this.logger.info('Платёж отменен в системе', {
            paymentId: payment.id,
            userRole,
          });

          try {
            const receipt = await this.createYookassaReceipt(
              paymentId,
              'refund',
            );
            await this.paymentRepository.updateReceiptId(
              payment.id,
              receipt.id,
            );
            this.logger.info('Чек возврата создан', {
              paymentId: payment.id,
              receiptId: receipt.id,
              userRole,
            });
          } catch (error) {
            this.logger.error('Ошибка создания чека возврата', {
              paymentId: payment.id,
              error: error.message,
              userRole,
            });
          }

          const duration = Date.now() - startTime;
          this.logger.info('Отмена платежа завершена', {
            paymentId,
            duration,
            userRole,
          });

          return { message: 'Payment canceled' };
        } catch (error) {
          const duration = Date.now() - startTime;
          this.logger.error('Ошибка отмены платежа', {
            paymentId,
            userId,
            duration,
            error: error.message,
            stack: error.stack,
            userRole,
          });
          throw error;
        }
      },
    );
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
      this.logger.warn('Время отмены аренды истекло', {
        rentalDate: rentalDateOnly,
        today: todayOnly,
      });
      throw new BadRequestException(
        'Время отмены аренды истекло (можно отменить только до дня аренды)',
      );
    }

    this.logger.debug('Отмена разрешена', {
      rentalDate: rentalDateOnly,
      today: todayOnly,
    });
  }

  async createPayment(
    userId: string,
    dto: CreatePaymentDto,
    coworkingId: number,
    userRole: string = 'anonymous',
  ) {
    return this.metricsService.trackOperation<any>(
      'payments',
      'create_payment',
      userRole,
      async () => {
        const startTime = Date.now();
        this.logger.info('Создание платежа', {
          userId,
          coworkingId,
          userRole,
          timeStart: dto.timeStart,
          timeEnd: dto.timeEnd,
        });

        try {
          await this.cleanupPendingPayment(userId, coworkingId);

          const [coworking, user] = await Promise.all([
            this.coworkingRepository.getCoworkingByIdWithPicture(coworkingId),
            this.userRepository.getUserById(userId),
          ]);

          if (!coworking) {
            this.logger.error('Коворкинг не найден', { coworkingId, userRole });
            throw new NotFoundException('Коворкинг не найден');
          }

          if (coworking.status !== true) {
            this.logger.warn('Коворкинг закрыт', { coworkingId: coworking.id });
            throw new ForbiddenException('Коворкинг закрыт на текущий момент');
          }

          if (!user) {
            this.logger.error('Пользователь не найден', { userId, userRole });
            throw new NotFoundException('Пользователь не найден');
          }

          if (!user.isActivated) {
            this.logger.error('Почта не активирована', { userId, userRole });
            throw new ForbiddenException('Почта не активирована');
          }

          const amount = this.calculatePaymentAmount(
            coworking.price,
            dto.timeStart,
            dto.timeEnd,
          );

          this.logger.debug('Сумма платежа рассчитана', {
            pricePerHour: coworking.price,
            amount,
            userRole,
          });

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

          const accessCode = this.qrCodeService.generateAccessCode(
            paymentData.id,
            rentalRecord.id,
            dto.timeStart,
            dto.timeEnd,
          );

          const qrCodeData = this.qrCodeService.generateQRCodeData(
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

          this.logger.info('Платёж создан', {
            paymentId: paymentData.id,
            status: paymentData.status,
            rentalId: rentalRecord.id,
            userRole,
          });

          if (paymentData.status === 'succeeded') {
            await this.createYookassaReceipt(paymentData.id);
          }

          await this.sendImmediateNotificationIfNeeded(rentalRecord);

          const duration = Date.now() - startTime;
          this.logger.info('Создание платежа завершено', {
            paymentId: paymentData.id,
            duration,
            userRole,
            confirmationUrl: paymentData.confirmation?.confirmation_url,
          });

          return {
            confirmationUrl: paymentData.confirmation.confirmation_url,
            paymentId: paymentData.id,
          };
        } catch (error) {
          const duration = Date.now() - startTime;
          if (
            error instanceof NotFoundException ||
            error instanceof ForbiddenException ||
            error instanceof BadRequestException
          ) {
            this.logger.warn('Пользовательская ошибка', {
              userId,
              coworkingId,
              duration,
              userRole,
              error: error.message,
            });
            throw error;
          }

          this.logger.error('Внутренняя ошибка сервера', {
            userId,
            coworkingId,
            duration,
            userRole,
            error: error.message,
            stack: error.stack,
          });
          throw new InternalServerErrorException({
            error: 'Ошибка создания платежа111',
            details: error.response?.data || error.message,
          });
        }
      },
    );
  }

  private async cleanupPendingPayment(userId: string, coworkingId: number) {
    this.logger.debug('Очистка старых pending платежей', {
      userId,
      coworkingId,
    });

    const existingRental = await this.paymentRepository.findPendingRental(
      userId,
      coworkingId,
    );

    if (existingRental?.Payment) {
      this.logger.info('Найден старый pending платеж', {
        paymentId: existingRental.Payment.paymentId,
      });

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
        this.logger.error('Ошибка отмены старого платежа', {
          paymentId: existingRental.Payment.paymentId,
          error: error.message,
        });
      }

      await this.paymentRepository.deletePaymentAndRental(
        existingRental.Payment.id,
        existingRental.id,
      );

      this.logger.info('Старые записи удалены', {
        rentalId: existingRental.id,
        paymentId: existingRental.Payment.id,
      });
    }
  }

  private async cancelYookassaPayment(paymentId: string) {
    this.logger.info('Отмена платежа в YooKassa', {
      paymentId,
    });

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
      this.logger.info('Платёж отменен в YooKassa', { paymentId });
    } catch (error) {
      this.logger.error('Ошибка отмены платежа в YooKassa', {
        paymentId,
        error: error.message,
      });
      throw new InternalServerErrorException('Не удалось отменить платеж');
    }
  }

  private calculatePaymentAmount(
    price: number,
    timeStart: Date,
    timeEnd: Date,
  ): number {
    const start = new Date(timeStart);
    const end = new Date(timeEnd);
    const durationHours = (end.getTime() - start.getTime()) / 3_600_000;
    const amount = parseFloat((durationHours * price).toFixed(2));

    this.logger.debug('Расчет суммы платежа', {
      price,
      durationHours,
      amount,
    });

    return amount;
  }

  private buildPaymentPayload(
    amount: number,
    coworkingName: string,
    email: string,
  ) {
    this.logger.debug('Формирование payload для YooKassa', {
      amount,
      coworkingName,
      email,
    });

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
    userRole: string = 'anonymous',
    page: number = 1,
    pageSize: number = 12,
  ) {
    return this.metricsService.trackOperation<any>(
      'payments',
      'get_user_payments',
      userRole,
      async () => {
        const startTime = Date.now();
        this.logger.info('Получение платежей пользователя', {
          userId,
          userRole,
          page,
          pageSize,
        });

        const user = await this.userRepository.getUserById(userId);
        if (!user) {
          throw new NotFoundException('Пользователь не найден');
        }

        const [payments, totalCount] = await Promise.all([
          this.paymentRepository.findUserPayments(userId, page, pageSize),
          this.paymentRepository.countUserPayments(userId),
        ]);

        const duration = Date.now() - startTime;
        this.logger.info('Платежи пользователя получены', {
          userId,
          userRole,
          count: payments.length,
          duration,
        });

        return {
          items: payments.map((payment) => ({
            coworkingName: payment.RentalRecord.Coworking.name,
            dateOfRent: payment.RentalRecord.date_of_rent,
            timeStart: payment.RentalRecord.time_start,
            timeEnd: payment.RentalRecord.time_end,
            amount: payment.amount,
            paymentId: payment.paymentId,
          })),
          totalCount,
        };
      },
    );
  }

  async checkAvailability(
    coworkingId: number,
    start: Date,
    end: Date,
    userRole: string = 'anonymous',
  ) {
    return this.metricsService.trackOperation<any>(
      'payments',
      'check_availability',
      userRole,
      async () => {
        const startTime = Date.now();
        this.logger.info('Проверка доступности коворкинга', {
          coworkingId,
          start,
          end,
          userRole,
        });

        try {
          const coworking =
            await this.coworkingRepository.getCoworkingByIdTime(coworkingId);

          if (!coworking) {
            this.logger.error('Коворкинг не найден', { coworkingId, userRole });
            throw new NotFoundException('Коворкинг не найден');
          }

          const workStart = this.extractHour(coworking.openingTime);
          const workEnd = this.extractHour(coworking.closingTime);

          const rentals = await this.paymentRepository.findActiveRentals(
            coworkingId,
            start,
            end,
          );

          const busySlots = rentals.map((rental) => ({
            start: this.extractHour(new Date(rental.time_start)),
            end: this.extractHour(new Date(rental.time_end)),
          }));

          const availableSlots = this.calculateAvailableSlots(
            workStart,
            workEnd,
            busySlots,
          );

          const duration = Date.now() - startTime;
          this.logger.info('Доступность коворкинга проверена', {
            coworkingId,
            userRole,
            availableSlotsCount: availableSlots.length,
            busySlotsCount: busySlots.length,
            duration,
          });

          return {
            availableSlots,
            workHours: { open: workStart, close: workEnd },
          };
        } catch (error) {
          const duration = Date.now() - startTime;
          this.logger.error('Ошибка проверки доступности коворкинга', {
            coworkingId,
            userRole,
            duration,
            error: error.message,
          });
          throw error;
        }
      },
    );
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

  async getReceipt(
    paymentId: string,
    userId: string,
    userRole: string = 'anonymous',
  ) {
    return this.metricsService.trackOperation<any>(
      'payments',
      'get_receipt',
      userRole,
      async () => {
        const startTime = Date.now();
        this.logger.info('Получение чека', {
          paymentId,
          userId,
          userRole,
        });

        try {
          const payment = await this.paymentRepository.findPaymentForReceipt(
            paymentId,
            userId,
          );

          if (!payment) {
            this.logger.error('Платёж не найден', {
              paymentId,
              userId,
              userRole,
            });
            throw new NotFoundException('Платёж не найден');
          }

          if (!payment.receiptId) {
            this.logger.error('Чек не найден для платежа', {
              paymentId,
              userRole,
            });
            throw new NotFoundException('Чек не найден');
          }

          const response = await lastValueFrom(
            this.httpService.get(
              `https://api.yookassa.ru/v3/receipts/${payment.receiptId}`,
              {
                headers: { Authorization: `Basic ${this.authString}` },
              },
            ),
          );

          const duration = Date.now() - startTime;
          this.logger.info('Чек успешно получен', {
            paymentId,
            userRole,
            receiptId: payment.receiptId,
            duration,
          });

          return { ...response.data, paymentNumber: payment.id };
        } catch (error) {
          const duration = Date.now() - startTime;
          this.logger.error('Ошибка получения чека', {
            paymentId,
            userRole,
            duration,
            error: error.message,
          });
          throw new InternalServerErrorException(
            'Failed to fetch receipt from YooKassa',
          );
        }
      },
    );
  }

  async getCoworkingByPayment(
    paymentId: string,
    userId: string,
    userRole: string = 'anonymous',
  ) {
    return this.metricsService.trackOperation<any>(
      'payments',
      'get_coworking_by_payment',
      userRole,
      async () => {
        const startTime = Date.now();
        this.logger.info('Поиск коворкинга по платежу', {
          paymentId,
          userId,
          userRole,
        });

        try {
          const coworkingId =
            await this.paymentRepository.findCoworkingIdByPayment(
              paymentId,
              userId,
            );

          if (!coworkingId) {
            this.logger.error('Коворкинг не найден для платежа', {
              paymentId,
              userRole,
            });
            throw new NotFoundException('Коворкинг не найден');
          }

          const duration = Date.now() - startTime;
          this.logger.info('Коворкинг найден', {
            paymentId,
            userRole,
            coworkingId,
            duration,
          });

          return coworkingId;
        } catch (error) {
          const duration = Date.now() - startTime;
          this.logger.error('Ошибка поиска коворкинга по платежу', {
            paymentId,
            userRole,
            duration,
            error: error.message,
          });
          throw error;
        }
      },
    );
  }

  async getAvailableDates(
    coworkingId: number,
    start: Date,
    end: Date,
    userRole: string = 'anonymous',
  ) {
    const cacheKey = `available_dates_${coworkingId}_${start.toISOString().split('T')[0]}_${end.toISOString().split('T')[0]}`;
    const cached = await this.cacheManager.get(cacheKey);
    if (cached) {
      return cached;
    }
    return this.metricsService.trackOperation<any>(
      'payments',
      'get_available_dates',
      userRole,
      async () => {
        const startTime = Date.now();
        this.logger.info('Получение доступных дат', {
          coworkingId,
          start,
          end,
          userRole,
        });

        try {
          const coworking =
            await this.coworkingRepository.getCoworkingByIdTime(coworkingId);
          if (!coworking) {
            throw new NotFoundException('Коворкинг не найден');
          }

          const rentals = await this.paymentRepository.findActiveRentalsInRange(
            coworkingId,
            start,
            end,
          );

          const rentalsByDay = this.groupRentalsByDay(rentals);

          const allDays: Array<{
            date: string;
            hasSlots: boolean;
            availableSlots: Array<{ startHour: number; endHour: number }>;
            isToday: boolean;
          }> = [];

          const currentDate = new Date(start);
          const lastDate = new Date(end);

          const workStart = this.extractHour(coworking.openingTime);
          const workEnd = this.extractHour(coworking.closingTime);

          const todayStr = new Date().toISOString().split('T')[0];

          while (currentDate <= lastDate) {
            const dateStr = currentDate.toISOString().split('T')[0];
            const busySlots = rentalsByDay[dateStr] || [];

            const availableSlots = this.calculateAvailableSlots(
              workStart,
              workEnd,
              busySlots,
            );

            allDays.push({
              date: dateStr,
              hasSlots: availableSlots.length > 0,
              availableSlots,
              isToday: dateStr === todayStr,
            });

            currentDate.setDate(currentDate.getDate() + 1);
          }

          const duration = Date.now() - startTime;
          this.logger.info('Доступные даты получены', {
            coworkingId,
            userRole,
            duration,
            totalDays: allDays.length,
          });

          await this.cacheManager.set(cacheKey, allDays, 60 * 1000);
          return allDays;
        } catch (error) {
          const duration = Date.now() - startTime;
          this.logger.error('Ошибка получения доступных дат', {
            coworkingId,
            userRole,
            duration,
            error: error.message,
          });
          throw error;
        }
      },
    );
  }

  private extractHour(dateTime: Date): number {
    return new Date(dateTime).getUTCHours() + 3;
  }

  private groupRentalsByDay(
    rentals: any[],
  ): Record<string, Array<{ start: number; end: number }>> {
    const grouped: Record<string, Array<{ start: number; end: number }>> = {};

    rentals.forEach((rental) => {
      const startDate = new Date(rental.time_start);
      const endDate = new Date(rental.time_end);

      // Если аренда идет через несколько дней, разбиваем по дням
      const currentDay = new Date(startDate);
      currentDay.setHours(0, 0, 0, 0);

      const endDay = new Date(endDate);
      endDay.setHours(0, 0, 0, 0);

      while (currentDay <= endDay) {
        const dateStr = currentDay.toISOString().split('T')[0];

        if (!grouped[dateStr]) {
          grouped[dateStr] = [];
        }

        // Рассчитываем время аренды для текущего дня
        let dayStartHour = 0;
        let dayEndHour = 24;

        if (currentDay.getTime() === startDate.getTime()) {
          // Первый день аренды
          dayStartHour = startDate.getHours() + startDate.getMinutes() / 60;
        }

        if (currentDay.getTime() === endDay.getTime()) {
          // Последний день аренды
          dayEndHour = endDate.getHours() + endDate.getMinutes() / 60;
        }

        // Округляем до целых часов для слотов
        const startHour = Math.floor(dayStartHour);
        const endHour = Math.ceil(dayEndHour);

        // Добавляем слот только если он имеет длительность
        if (endHour > startHour) {
          grouped[dateStr].push({
            start: startHour,
            end: endHour,
          });
        }

        // Переход к следующему дню
        currentDay.setDate(currentDay.getDate() + 1);
      }
    });

    return grouped;
  }
}
