import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { CACHE_MANAGER, Cache } from '@nestjs/cache-manager';
import { CreatePaymentDto, ExtendRentalDto } from '../dto/payments.dto';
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

    await this.paymentRepository.updatePaymentStatus(payment.id, 'refunded');
    this.logger.info('Статус платежа обновлён на refunded', {
      paymentId: payment.id,
    });

    const rental = await this.paymentRepository.findRentalWithDetails(
      payment.rentalRecordId,
    );

    const hasSucceededPayments = rental.Payment.some(
      (p) => p.paymentStatus === 'succeeded',
    );

    if (!hasSucceededPayments) {
      await this.paymentRepository.updateRentalStatus(rental.id, 'refunded');
      this.logger.info('Статус аренды обновлён на refunded', {
        rentalId: rental.id,
      });

      try {
        const calendarEvent =
          await this.googleCalendarEventRepo.findByRentalRecordId(rental.id);
        if (calendarEvent) {
          await this.googleCalendarService.deleteEvent(
            rental.userId,
            calendarEvent.googleEventId,
          );
          await this.googleCalendarEventRepo.deleteByRentalRecordId(rental.id);
          this.logger.info('Событие Google Calendar удалено при возврате', {
            rentalId: rental.id,
          });
        }
      } catch (error) {
        this.logger.error('Ошибка удаления события Google Calendar', {
          rentalId: rental.id,
          error: error.message,
        });
      }
    }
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
        await this.paymentRepository.updatePaymentStatus(payment.id, status);
        this.logger.info('Статус платежа обновлён', {
          paymentId: payment.id,
          status,
        });
        break;

      default:
        this.logger.debug('Получен необрабатываемый статус платежа', {
          paymentId: payment.id,
          status,
        });
    }
  }

  private async handleSuccessfulPayment(payment: any) {
    this.logger.info('Обработка успешного платежа', {
      paymentId: payment.id,
      metadata: payment.metadata,
    });

    if (
      payment.metadata?.type === 'extension' ||
      payment.metadata?.type === 'merge'
    ) {
      await this.handleExtensionPayment(payment);
      return;
    }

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
        this.logger.info('Отмена аренды', {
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

          const rental = payment.RentalRecord;

          this.validateCancellationTime(rental.date_of_rent);

          const succeededPayments = rental.Payment.filter(
            (p) => p.paymentStatus === 'succeeded',
          );

          if (succeededPayments.length === 0) {
            this.logger.warn('Нет успешных платежей для возврата', {
              rentalId: rental.id,
            });
          }

          for (const p of succeededPayments) {
            try {
              const refundPayload = {
                amount: { value: p.amount.toFixed(2), currency: 'RUB' },
                payment_id: p.paymentId,
                receipt: {
                  customer: { email: rental.User.email },
                  items: [
                    {
                      description: `Возврат за аренду коворкинга ${rental.Coworking.name}`,
                      quantity: 1,
                      amount: { value: p.amount.toFixed(2), currency: 'RUB' },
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

              await this.paymentRepository.updatePaymentStatus(
                p.id,
                'refunded',
              );

              try {
                const receipt = await this.createYookassaReceipt(
                  p.paymentId,
                  'refund',
                );
                await this.paymentRepository.updateReceiptId(p.id, receipt.id);
                this.logger.info('Чек возврата создан', {
                  paymentId: p.id,
                  receiptId: receipt.id,
                });
              } catch (receiptError) {
                this.logger.error('Ошибка создания чека возврата', {
                  paymentId: p.id,
                  error: receiptError.message,
                });
              }
            } catch (refundError) {
              this.logger.error('Ошибка выполнения возврата в ЮKassa', {
                paymentId: p.paymentId,
                error: refundError.message,
              });
            }
          }

          await this.paymentRepository.updateRentalStatus(
            rental.id,
            'canceled',
          );

          try {
            const calendarEvent =
              await this.googleCalendarEventRepo.findByRentalRecordId(
                rental.id,
              );
            if (calendarEvent) {
              await this.googleCalendarService.deleteEvent(
                rental.userId,
                calendarEvent.googleEventId,
              );
              await this.googleCalendarEventRepo.deleteByRentalRecordId(
                rental.id,
              );
              this.logger.info('Событие Google Calendar удалено', {
                rentalId: rental.id,
                eventId: calendarEvent.googleEventId,
              });
            }
          } catch (error) {
            this.logger.error(
              'Ошибка при удалении события из Google Calendar',
              {
                rentalId: rental.id,
                error: error.message,
              },
            );
          }

          const duration = Date.now() - startTime;
          this.logger.info('Отмена аренды завершена', {
            rentalId: rental.id,
            duration,
            userRole,
          });

          return { message: 'Rental canceled successfully' };
        } catch (error) {
          const duration = Date.now() - startTime;
          this.logger.error('Ошибка отмены аренды', {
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
            throw new NotFoundException('Коворкинг не найден');
          }
          if (coworking.status !== true) {
            throw new ForbiddenException('Коворкинг закрыт на текущий момент');
          }
          if (!user) {
            throw new NotFoundException('Пользователь не найден');
          }
          if (!user.isActivated) {
            throw new ForbiddenException('Почта не активирована');
          }

          const isAvailable = await this.checkAvailability(
            coworkingId,
            dto.timeStart,
            dto.timeEnd,
            userRole,
          );
          if (!isAvailable.availableSlots.length) {
            throw new BadRequestException('Выбранное время недоступно');
          }

          const existingRental =
            await this.paymentRepository.findExistingRentalForMerge(
              userId,
              coworkingId,
              dto.timeStart,
              dto.timeEnd,
            );

          let amount: number;
          let rentalRecordId: number;
          let rentalRecord: any;
          let isMerge = false;
          let newTimeStart = dto.timeStart;
          let newTimeEnd = dto.timeEnd;

          if (existingRental) {
            isMerge = true;
            rentalRecordId = existingRental.id;

            newTimeStart = new Date(
              Math.min(
                existingRental.time_start.getTime(),
                dto.timeStart.getTime(),
              ),
            );
            newTimeEnd = new Date(
              Math.max(
                existingRental.time_end.getTime(),
                dto.timeEnd.getTime(),
              ),
            );

            const isAvailableWithExclusion = await this.checkAvailability(
              coworkingId,
              newTimeStart,
              newTimeEnd,
              userRole,
              existingRental.id,
            );
            if (!isAvailableWithExclusion.availableSlots.length) {
              throw new BadRequestException(
                'Невозможно объединить аренды: интервал пересекается с другими бронями',
              );
            }

            const existingDuration =
              (existingRental.time_end.getTime() -
                existingRental.time_start.getTime()) /
              3_600_000;
            const newDuration =
              (newTimeEnd.getTime() - newTimeStart.getTime()) / 3_600_000;
            const additionalHours = newDuration - existingDuration;
            amount = parseFloat((additionalHours * coworking.price).toFixed(2));

            this.logger.info('Объединение с существующей арендой', {
              existingRentalId: existingRental.id,
              newTimeStart,
              newTimeEnd,
              additionalHours,
              amount,
            });
          } else {
            amount = this.calculatePaymentAmount(
              coworking.price,
              dto.timeStart,
              dto.timeEnd,
            );

            rentalRecord = await this.paymentRepository.createRentalRecord(
              userId,
              coworkingId,
              dto,
            );
            rentalRecordId = rentalRecord.id;

            this.logger.debug('Создана новая запись аренды', {
              rentalId: rentalRecord.id,
            });
          }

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

          const accessCode = this.qrCodeService.generateAccessCode(
            paymentData.id,
            rentalRecordId,
            isMerge ? newTimeStart : dto.timeStart,
            isMerge ? newTimeEnd : dto.timeEnd,
          );
          const qrCodeData = this.qrCodeService.generateQRCodeData(
            paymentData.id,
            rentalRecordId,
            coworkingId,
            userId,
            accessCode,
            isMerge ? newTimeStart : dto.timeStart,
            isMerge ? newTimeEnd : dto.timeEnd,
          );

          let metadata: any = null;
          if (isMerge) {
            metadata = {
              type: 'merge',
              rentalId: rentalRecordId,
              newTimeStart,
              newTimeEnd,
              previousTimeStart: existingRental.time_start,
              previousTimeEnd: existingRental.time_end,
            };
          }

          const createdPayment =
            await this.paymentRepository.createPaymentRecord(
              rentalRecordId,
              paymentData.id,
              paymentData.status,
              amount,
              qrCodeData,
              accessCode,
              metadata,
            );

          if (isMerge) {
            await this.paymentRepository.updateRentalTimeRange(
              rentalRecordId,
              newTimeStart,
              newTimeEnd,
            );

            const primaryPayment = existingRental.Payment.sort(
              (a, b) => a.createdAt.getTime() - b.createdAt.getTime(),
            )[0];
            if (primaryPayment) {
              const newAccessCode = this.qrCodeService.generateAccessCode(
                primaryPayment.paymentId,
                rentalRecordId,
                newTimeStart,
                newTimeEnd,
              );
              const newQrCodeData = this.qrCodeService.generateQRCodeData(
                primaryPayment.paymentId,
                rentalRecordId,
                coworkingId,
                userId,
                newAccessCode,
                newTimeStart,
                newTimeEnd,
              );
              await this.paymentRepository.updateQRCodeData(
                primaryPayment.id,
                newQrCodeData,
                newAccessCode,
              );
            }

            try {
              const calendarEvent =
                await this.googleCalendarEventRepo.findByRentalRecordId(
                  rentalRecordId,
                );
              if (calendarEvent) {
                await this.googleCalendarService.updateEvent(
                  userId,
                  calendarEvent.googleEventId,
                  newTimeStart,
                  newTimeEnd,
                );
                this.logger.info(
                  'Событие Google Calendar обновлено при объединении',
                  {
                    rentalId: rentalRecordId,
                  },
                );
              }
            } catch (error) {
              this.logger.error(
                'Ошибка обновления Google Calendar при объединении',
                {
                  rentalId: rentalRecordId,
                  error: error.message,
                },
              );
            }
          }

          this.logger.info('Платёж создан', {
            paymentId: paymentData.id,
            status: paymentData.status,
            rentalId: rentalRecordId,
            isMerge,
            userRole,
          });

          if (paymentData.status === 'succeeded') {
            await this.handleSuccessfulPayment(createdPayment);
            await this.createYookassaReceipt(paymentData.id).catch((err) =>
              this.logger.error('Ошибка создания чека', {
                paymentId: paymentData.id,
                error: err.message,
              }),
            );
          }

          const rental = isMerge
            ? await this.paymentRepository.findRentalWithDetails(rentalRecordId)
            : rentalRecord;
          await this.sendImmediateNotificationIfNeeded(rental);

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
            error: 'Ошибка создания платежа',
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

    if (existingRental?.Payment?.length > 0) {
      this.logger.info('Найдена старая pending аренда', {
        rentalId: existingRental.id,
        paymentsCount: existingRental.Payment.length,
      });

      for (const payment of existingRental.Payment) {
        try {
          const paymentResponse = await lastValueFrom(
            this.httpService.get(
              `https://api.yookassa.ru/v3/payments/${payment.paymentId}`,
              { headers: { Authorization: `Basic ${this.authString}` } },
            ),
          );

          if (paymentResponse.data.status === 'pending') {
            await this.cancelYookassaPayment(payment.paymentId);
            this.logger.debug('Pending платёж отменён в ЮKassa', {
              paymentId: payment.paymentId,
            });
          }
        } catch (error) {
          this.logger.error('Ошибка отмены старого платежа в ЮKassa', {
            paymentId: payment.paymentId,
            error: error.message,
          });
        }
      }

      try {
        await this.paymentRepository.deleteRental(existingRental.id);
        this.logger.info('Старая аренда и все её платежи удалены', {
          rentalId: existingRental.id,
        });
      } catch (deleteError) {
        this.logger.error('Ошибка удаления старой аренды', {
          rentalId: existingRental.id,
          error: deleteError.message,
        });
      }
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
    filters?: {
      isCurrent?: boolean;
      search?: string;
      dateFrom?: Date;
      dateTo?: Date;
    },
  ) {
    return this.metricsService.trackOperation<any>(
      'payments',
      'get_user_payments',
      userRole,
      async () => {
        const startTime = Date.now();
        this.logger.info('Получение аренд пользователя', {
          userId,
          userRole,
          page,
          pageSize,
          filters,
        });

        const user = await this.userRepository.getUserById(userId);
        if (!user) throw new NotFoundException('Пользователь не найден');

        const { rentals, totalCount } =
          await this.paymentRepository.findUserRentalsWithFilters(
            userId,
            page,
            pageSize,
            filters || {},
          );

        const now = new Date();

        const items = rentals.map((rental) => {
          const totalAmount = rental.Payment.reduce(
            (sum, p) => sum + p.amount,
            0,
          );
          const primaryPayment = rental.Payment[0] || null;

          const isCurrent =
            rental.time_end >= now &&
            !['canceled', 'refunded'].includes(rental.status);

          return {
            rentalId: rental.id,
            coworkingId: rental.Coworking.id,
            coworkingName: rental.Coworking.name,
            pricePerHour: rental.Coworking.price,
            dateOfRent: rental.date_of_rent,
            timeStart: rental.time_start,
            timeEnd: rental.time_end,
            amount: totalAmount,
            paymentId: primaryPayment?.paymentId,
            status: rental.status,
            isCurrent,
          };
        });

        const duration = Date.now() - startTime;
        this.logger.info('Аренды пользователя получены', {
          userId,
          count: items.length,
          duration,
        });

        return {
          items,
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
    excludeRentalId?: number,
  ) {
    return this.metricsService.trackOperation<any>(
      'payments',
      'check_availability',
      userRole,
      async () => {
        const startTime = Date.now();
        this.logger.info('Проверка доступности коворкинга', {
          coworkingId,
          start: start.toISOString(),
          end: end.toISOString(),
          excludeRentalId,
          userRole,
        });

        if (start >= end) {
          throw new BadRequestException(
            'Дата начала должна быть раньше даты окончания',
          );
        }

        const coworking =
          await this.coworkingRepository.getCoworkingByIdTime(coworkingId);
        if (!coworking) {
          throw new NotFoundException('Коворкинг не найден');
        }

        const workStart = this.extractHour(coworking.openingTime);
        const workEnd = this.extractHour(coworking.closingTime);

        let rentals;
        if (excludeRentalId) {
          rentals = await this.paymentRepository.findActiveRentalsWithExclusion(
            coworkingId,
            start,
            end,
            excludeRentalId,
          );
        } else {
          rentals = await this.paymentRepository.findActiveRentals(
            coworkingId,
            start,
            end,
          );
        }

        const busySlots = rentals.map((rental) => ({
          start: this.extractHour(new Date(rental.time_start)),
          end: this.extractHour(new Date(rental.time_end)),
        }));

        this.logger.debug('Найденные занятые слоты', {
          busySlots: busySlots.map((s) => `${s.start}-${s.end}`).join(', '),
          count: busySlots.length,
        });

        const availableSlots = this.calculateAvailableSlots(
          workStart,
          workEnd,
          busySlots,
        );

        this.logger.debug('Свободные слоты', {
          availableSlots: availableSlots
            .map((s) => `${s.startHour}-${s.endHour}`)
            .join(', '),
          count: availableSlots.length,
        });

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

          const workStart = this.extractHour(coworking.openingTime);
          const workEnd = this.extractHour(coworking.closingTime);

          const allDays: Array<{
            date: string;
            hasSlots: boolean;
            availableSlots: Array<{ startHour: number; endHour: number }>;
            isToday: boolean;
          }> = [];

          const currentDate = new Date(start);
          const lastDate = new Date(end);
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

      const startHour = this.extractHour(startDate);
      const endHour = this.extractHour(endDate);

      const startDay = new Date(startDate);
      startDay.setHours(0, 0, 0, 0);
      const endDay = new Date(endDate);
      endDay.setHours(0, 0, 0, 0);

      const currentDay = new Date(startDay);

      while (currentDay <= endDay) {
        const dateStr = currentDay.toISOString().split('T')[0];

        if (!grouped[dateStr]) {
          grouped[dateStr] = [];
        }

        let dayStartHour = 0;
        let dayEndHour = 24;

        if (currentDay.getTime() === startDay.getTime()) {
          dayStartHour = startHour;
        }
        if (currentDay.getTime() === endDay.getTime()) {
          dayEndHour = endHour;
        }

        grouped[dateStr].push({
          start: dayStartHour,
          end: dayEndHour,
        });

        currentDay.setDate(currentDay.getDate() + 1);
      }
    });

    return grouped;
  }

  async extendRental(
    userId: string,
    paymentId: string,
    dto: ExtendRentalDto,
    userRole: string = 'anonymous',
  ) {
    return this.metricsService.trackOperation<any>(
      'payments',
      'extend_rental',
      userRole,
      async () => {
        const startTime = Date.now();
        this.logger.info('Продление аренды', {
          userId,
          paymentId,
          newEndTime: dto.newEndTime,
          userRole,
        });

        const rental = await this.paymentRepository.findRentalByPaymentId(
          paymentId,
          userId,
        );
        if (!rental) {
          throw new NotFoundException('Аренда не найдена');
        }

        if (rental.status === 'canceled' || rental.status === 'refunded') {
          throw new BadRequestException('Нельзя продлить отменённую аренду');
        }

        if (dto.newEndTime <= rental.time_end) {
          throw new BadRequestException(
            'Новое время окончания должно быть позже текущего',
          );
        }

        const coworking = await this.coworkingRepository.getCoworkingByIdTime(
          rental.coworkingId,
        );
        if (!coworking) {
          throw new NotFoundException('Коворкинг не найден');
        }
        const closingHour = this.extractHour(coworking.closingTime);
        const newEndHour =
          dto.newEndTime.getHours() + dto.newEndTime.getMinutes() / 60;
        if (newEndHour > closingHour) {
          throw new BadRequestException(
            `Время окончания не может быть позже закрытия коворкинга (${closingHour}:00)`,
          );
        }

        const isAvailable = await this.checkAvailabilityForExtension(
          rental.coworkingId,
          rental.time_end,
          dto.newEndTime,
          rental.id,
        );
        if (!isAvailable) {
          throw new BadRequestException('Выбранное время недоступно');
        }

        const additionalHours =
          (dto.newEndTime.getTime() - rental.time_end.getTime()) / 3_600_000;
        const additionalAmount = parseFloat(
          (additionalHours * rental.Coworking.price).toFixed(2),
        );

        const paymentPayload = this.buildExtensionPaymentPayload(
          additionalAmount,
          rental.Coworking.name,
          rental.User.email,
          rental.time_end,
          dto.newEndTime,
        );

        const paymentResponse = await this.makeYookassaRequest(
          'https://api.yookassa.ru/v3/payments',
          paymentPayload,
        );
        const paymentData = paymentResponse.data;

        const accessCode = this.qrCodeService.generateAccessCode(
          paymentData.id,
          rental.id,
          dto.newEndTime,
          dto.newEndTime,
        );
        const qrCodeData = this.qrCodeService.generateQRCodeData(
          paymentData.id,
          rental.id,
          rental.coworkingId,
          userId,
          accessCode,
          rental.time_start,
          dto.newEndTime,
        );

        const metadata = {
          type: 'extension',
          rentalId: rental.id,
          newEndTime: dto.newEndTime,
        };
        const createdPayment = await this.paymentRepository.createPaymentRecord(
          rental.id,
          paymentData.id,
          paymentData.status,
          additionalAmount,
          qrCodeData,
          accessCode,
          metadata,
        );

        this.logger.info('Платёж продления создан', {
          paymentId: paymentData.id,
          status: paymentData.status,
          rentalId: rental.id,
          userRole,
        });

        if (paymentData.status === 'succeeded') {
          await this.handleExtensionPayment(createdPayment);
          await this.createYookassaReceipt(paymentData.id).catch((err) =>
            this.logger.error('Ошибка создания чека продления', {
              paymentId: paymentData.id,
              error: err.message,
            }),
          );
        }

        const duration = Date.now() - startTime;
        this.logger.info('Продление аренды инициировано', {
          rentalId: rental.id,
          paymentId: paymentData.id,
          duration,
          userRole,
        });

        return {
          confirmationUrl: paymentData.confirmation?.confirmation_url,
          paymentId: paymentData.id,
        };
      },
    );
  }

  private async finalizeExtension(
    rentalId: number,
    newEndTime: Date,
    newPaymentId: string,
    userRole: string,
  ) {
    await this.paymentRepository.updateRentalEndTime(rentalId, newEndTime);

    const rental = await this.paymentRepository.findRentalWithDetails(rentalId);
    const primaryPayment = rental.Payment.sort(
      (a, b) => a.createdAt.getTime() - b.createdAt.getTime(),
    )[0];
    if (primaryPayment) {
      const newAccessCode = this.qrCodeService.generateAccessCode(
        primaryPayment.paymentId,
        rentalId,
        rental.time_start,
        newEndTime,
      );
      const newQrCodeData = this.qrCodeService.generateQRCodeData(
        primaryPayment.paymentId,
        rentalId,
        rental.coworkingId,
        rental.userId,
        newAccessCode,
        rental.time_start,
        newEndTime,
      );
      await this.paymentRepository.updateQRCodeData(
        primaryPayment.id,
        newQrCodeData,
        newAccessCode,
      );
    }

    try {
      const calendarEvent =
        await this.googleCalendarEventRepo.findByRentalRecordId(rentalId);
      if (calendarEvent) {
        await this.googleCalendarService.updateEvent(
          rental.userId,
          calendarEvent.googleEventId,
          rental.time_start,
          newEndTime,
        );
        this.logger.info('Событие Google Calendar обновлено', {
          rentalId,
          eventId: calendarEvent.googleEventId,
        });
      }
    } catch (error) {
      this.logger.error('Ошибка обновления Google Calendar', {
        rentalId,
        error: error.message,
      });
    }
  }

  private async checkAvailabilityForExtension(
    coworkingId: number,
    start: Date,
    end: Date,
    excludeRentalId: number,
  ) {
    this.logger.debug('Проверка доступности для продления', {
      coworkingId,
      start: start.toISOString(),
      end: end.toISOString(),
      excludeRentalId,
    });

    const overlapping =
      await this.paymentRepository.findActiveRentalsWithExclusion(
        coworkingId,
        start,
        end,
        excludeRentalId,
      );

    return overlapping.length === 0;
  }

  private buildExtensionPaymentPayload(
    amount: number,
    coworkingName: string,
    email: string,
    currentEnd: Date,
    newEnd: Date,
  ) {
    return {
      amount: { value: amount.toFixed(2), currency: 'RUB' },
      capture: true,
      confirmation: {
        type: 'redirect',
        return_url: 'http://localhost:5173/coworkings', // поменять на прод
      },
      description: `Продление аренды "${coworkingName}" до ${newEnd.toLocaleString('ru-RU')}`,
      receipt: {
        customer: { email },
        items: [
          {
            description: `Продление аренды коворкинга (с ${currentEnd.toLocaleString('ru-RU')} до ${newEnd.toLocaleString('ru-RU')})`,
            quantity: 1,
            amount: { value: amount.toFixed(2), currency: 'RUB' },
            vat_code: 1,
            payment_subject: 'service',
          },
        ],
      },
    };
  }

  private async handleExtensionPayment(payment: any) {
    this.logger.info('Обработка успешного платежа продления/объединения', {
      paymentId: payment.id,
      metadata: payment.metadata,
    });

    const { rentalId, newEndTime, newTimeStart, newTimeEnd } = payment.metadata;
    if (!rentalId) {
      this.logger.error('Некорректные метаданные для продления/объединения', {
        paymentId: payment.id,
      });
      return;
    }

    let updatedStart: Date, updatedEnd: Date;
    if (newTimeStart && newTimeEnd) {
      updatedStart = new Date(newTimeStart);
      updatedEnd = new Date(newTimeEnd);
    } else if (newEndTime) {
      const rental =
        await this.paymentRepository.findRentalWithDetails(rentalId);
      updatedStart = rental.time_start;
      updatedEnd = new Date(newEndTime);
    } else {
      this.logger.error('Не указаны новые границы аренды', {
        paymentId: payment.id,
      });
      return;
    }

    await this.paymentRepository.updateRentalTimeRange(
      rentalId,
      updatedStart,
      updatedEnd,
    );

    const rental = await this.paymentRepository.findRentalWithDetails(rentalId);

    const primaryPayment = rental.Payment.sort(
      (a, b) => a.createdAt.getTime() - b.createdAt.getTime(),
    )[0];
    if (primaryPayment) {
      const newAccessCode = this.qrCodeService.generateAccessCode(
        primaryPayment.paymentId,
        rentalId,
        rental.time_start,
        rental.time_end,
      );
      const newQrCodeData = this.qrCodeService.generateQRCodeData(
        primaryPayment.paymentId,
        rentalId,
        rental.coworkingId,
        rental.userId,
        newAccessCode,
        rental.time_start,
        rental.time_end,
      );
      await this.paymentRepository.updateQRCodeData(
        primaryPayment.id,
        newQrCodeData,
        newAccessCode,
      );
    }

    try {
      const calendarEvent =
        await this.googleCalendarEventRepo.findByRentalRecordId(rentalId);
      if (calendarEvent) {
        await this.googleCalendarService.updateEvent(
          rental.userId,
          calendarEvent.googleEventId,
          rental.time_start,
          rental.time_end,
        );
        this.logger.info('Событие Google Calendar обновлено', {
          rentalId,
          eventId: calendarEvent.googleEventId,
        });
      }
    } catch (error) {
      this.logger.error('Ошибка обновления Google Calendar', {
        rentalId,
        error: error.message,
      });
    }

    if (!payment.receiptId) {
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
    }

    await this.sendImmediateNotificationIfNeeded(rental);
  }
}
