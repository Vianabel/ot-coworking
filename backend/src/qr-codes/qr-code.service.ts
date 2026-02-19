import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import * as crypto from 'crypto';
import { PaymentRepository } from '../payments/repositories/payment.repository';
import { RentalRepository } from '../payments/repositories/rental.repository';
import { PinoLogger } from 'nestjs-pino';
import { MetricsService } from '../metrics/metrics.service';

@Injectable()
export class QrCodeService {
  constructor(
    private readonly paymentRepository: PaymentRepository,
    private readonly rentalRepository: RentalRepository,
    private readonly logger: PinoLogger,
    private readonly metricsService: MetricsService,
  ) {
    this.logger.setContext(QrCodeService.name);
  }

  async getQRCode(
    paymentId: string,
    userId: string,
    userRole: string = 'anonymous',
  ) {
    return this.metricsService.trackOperation<any>(
      'qr_code',
      'get_qr_code',
      userRole,
      async () => {
        const startTime = Date.now();
        this.logger.info('Получение QR-кода', {
          paymentId,
          userId,
        });

        try {
          const payment = await this.paymentRepository.findPaymentWithDetails(
            paymentId,
            userId,
          );

          if (!payment) {
            this.logger.warn('Платёж не найден', { paymentId, userId });
            throw new NotFoundException('Платёж не найден');
          }

          if (payment.paymentStatus !== 'succeeded') {
            this.logger.warn('Некорректный статус платежа для QR-кода', {
              paymentId,
              status: payment.paymentStatus,
            });
            throw new ForbiddenException(
              'QR-код доступен только для успешных платежей',
            );
          }

          if (!payment.qrCodeData || !payment.accessCode) {
            this.logger.warn('QR-код еще не сгенерирован', { paymentId });
            throw new NotFoundException('QR-код еще не сгенерирован');
          }

          const duration = Date.now() - startTime;
          this.logger.info('QR-код успешно получен', {
            paymentId,
            duration,
          });

          return {
            signedData: payment.qrCodeData,
            accessCode: payment.accessCode,
          };
        } catch (error) {
          const duration = Date.now() - startTime;
          this.logger.error('Ошибка получения QR-кода', {
            paymentId,
            userId,
            duration,
            error: error.message,
          });
          throw error;
        }
      },
    );
  }

  async validateQRCode(signedData: string, userRole: string = 'anonymous') {
    return this.metricsService.trackOperation<any>(
      'qr_code',
      'validate_qr_code',
      userRole,
      async () => {
        const startTime = Date.now();
        this.logger.info('Валидация QR-кода', {
          signedDataLength: signedData?.length,
        });

        try {
          const data = JSON.parse(signedData);

          const expectedSignature = crypto
            .createHmac(
              'sha256',
              process.env.QR_CODE_SECRET || 'default-secret',
            )
            .update(JSON.stringify({ ...data, signature: undefined }))
            .digest('hex');

          if (data.signature !== expectedSignature) {
            this.logger.warn('Неверная подпись QR-кода');
            throw new UnauthorizedException('Неверная подпись');
          }

          const rental = await this.rentalRepository.findRentalWithDetails(
            data.rentalRecordId,
          );

          if (!rental || rental.status !== 'completed') {
            this.logger.warn('Аренда не активна', {
              rentalRecordId: data.rentalRecordId,
              status: rental?.status,
            });
            throw new ForbiddenException('Аренда не активна');
          }

          const now = new Date();
          const today = now.toISOString().split('T')[0];
          const currentHour = now.getUTCHours() + 3; // MSK timezone

          // Проверяем тип аренды
          if (data.days && data.days.length > 0) {
            // Мульти-дневная аренда
            this.logger.debug('Валидация мульти-дневной аренды', {
              daysCount: data.days.length,
              today,
              currentHour,
            });

            const dayAccess = data.days.find(d => d.date === today);
            
            if (!dayAccess) {
              this.logger.warn('Сегодня нет доступа по расписанию', {
                today,
                availableDates: data.days.map(d => d.date),
              });
              throw new ForbiddenException('Сегодня нет доступа по расписанию');
            }

            const startHour = parseInt(dayAccess.start.split(':')[0], 10);
            const endHour = parseInt(dayAccess.end.split(':')[0], 10);

            if (currentHour < startHour || currentHour >= endHour) {
              this.logger.warn('Вне времени доступа', {
                currentHour,
                startHour,
                endHour,
              });
              throw new ForbiddenException(
                `Вне времени доступа (${startHour}:00 - ${endHour}:00)`,
              );
            }
          } else {
            // Обычная аренда
            const startTimeRental = new Date(rental.time_start);
            const endTimeRental = new Date(rental.time_end);

            if (now < startTimeRental || now > endTimeRental) {
              this.logger.warn('Время аренды не корректно', {
                now,
                startTime: startTimeRental,
                endTime: endTimeRental,
              });
              throw new ForbiddenException('Время аренды не корректно');
            }
          }

          const duration = Date.now() - startTime;
          this.logger.info('QR-код успешно валидирован', {
            rentalRecordId: data.rentalRecordId,
            coworkingName: rental.Coworking?.name,
            duration,
            isMultiDay: !!data.days,
          });

          return {
            valid: true,
            rental: {
              coworkingName: rental.Coworking.name,
              timeStart: rental.time_start,
              timeEnd: rental.time_end,
              userName: rental.User.name,
              isMultiDay: !!data.days,
            },
          };
        } catch (error) {
          const duration = Date.now() - startTime;
          this.logger.error('Ошибка валидации QR-кода', {
            duration,
            error: error.message,
          });
          throw new NotFoundException('QR‑код отсутствует или некорректен');
        }
      },
    );
  }

  async validateAccessCode(accessCode: string, userRole: string = 'anonymous') {
    return this.metricsService.trackOperation<any>(
      'qr_code',
      'validate_access_code',
      userRole,
      async () => {
        const startTime = Date.now();
        this.logger.info('Валидация кода доступа');

        try {
          const activeRentals =
            await this.rentalRepository.findActiveRentalsWithDetails();

          this.logger.debug('Найдены активные аренды', {
            count: activeRentals.length,
          });

          const now = new Date();
          const today = now.toISOString().split('T')[0];
          const currentHour = now.getUTCHours() + 3; // MSK timezone

          for (const rental of activeRentals) {
            if (!rental.Payment) continue;

            // Проверяем мульти-дневную аренду
            if (rental.isMultiDay && rental.originalAmount) {
              // Для мульти-дневной аренды проверяем по времени начала/окончания
              const startTimeRental = new Date(rental.time_start);
              const endTimeRental = new Date(rental.time_end);
              
              const expectedCode = this.generateAccessCode(
                rental.Payment.paymentId,
                rental.id,
                rental.time_start,
                rental.time_end,
              );

              if (expectedCode === accessCode) {
                // Проверяем, есть ли доступ сегодня
                if (now < startTimeRental || now > endTimeRental) {
                  continue; // Не сегодня или вне диапазона дат
                }

                // Проверяем время суток
                const dailyStart = startTimeRental.getUTCHours() + 3;
                const dailyEnd = endTimeRental.getUTCHours() + 3;

                if (currentHour < dailyStart || currentHour >= dailyEnd) {
                  continue; // Вне времени доступа сегодня
                }

                const duration = Date.now() - startTime;
                this.logger.info('Код доступа успешно валидирован (мульти-день)', {
                  rentalId: rental.id,
                  paymentId: rental.Payment.paymentId,
                  duration,
                });

                return {
                  valid: true,
                  rental: {
                    coworkingName: rental.Coworking.name,
                    timeStart: rental.time_start,
                    timeEnd: rental.time_end,
                    userName: rental.User.name,
                    paymentId: rental.Payment.paymentId,
                    isMultiDay: true,
                  },
                };
              }
            } else {
              // Обычная аренда
              const expectedCode = this.generateAccessCode(
                rental.Payment.paymentId,
                rental.id,
                rental.time_start,
                rental.time_end,
              );

              if (expectedCode === accessCode) {
                const duration = Date.now() - startTime;
                this.logger.info('Код доступа успешно валидирован', {
                  rentalId: rental.id,
                  paymentId: rental.Payment.paymentId,
                  duration,
                });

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
          }

          this.logger.warn('Код доступа не найден среди активных аренд');
          throw new UnauthorizedException('Код доступа неверный');
        } catch (error) {
          const duration = Date.now() - startTime;
          if (error instanceof BadRequestException) {
            this.logger.error('Ошибка валидации кода доступа', {
              duration,
              error: error.message,
            });
            throw error;
          }
          this.logger.error('Системная ошибка валидации кода доступа', {
            duration,
            error: error.message,
            stack: error.stack,
          });
          throw new InternalServerErrorException(
            'Error validating access code',
          );
        }
      },
    );
  }

  generateAccessCode(
    paymentId: string,
    rentalRecordId: number,
    timeStart: Date,
    timeEnd: Date,
  ): string {
    this.logger.debug('Генерация кода доступа', {
      paymentId,
      rentalRecordId,
    });

    const dataString = `${paymentId}-${rentalRecordId}-${timeStart.getTime()}-${timeEnd.getTime()}`;
    const hash = crypto
      .createHmac('sha256', process.env.QR_CODE_SECRET || 'default-secret')
      .update(dataString)
      .digest('hex');
    const numericHash = parseInt(hash.substring(0, 6), 16);
    const code = (numericHash % 1000000).toString().padStart(6, '0');

    this.logger.debug('Код доступа сгенерирован', {
      paymentId,
      rentalRecordId,
      codePreview: `${code.substring(0, 2)}...`,
    });

    return code;
  }

  generateQRCodeData(
    paymentId: string,
    rentalRecordId: number,
    coworkingId: number,
    userId: string,
    accessCode: string,
    timeStart: Date,
    timeEnd: Date,
    isMultiDay: boolean = false,
    dailyStart?: number,
    dailyEnd?: number,
  ): string {
    this.logger.info('Генерация данных QR-кода', {
      paymentId,
      rentalRecordId,
      coworkingId,
      userId,
      isMultiDay,
    });

    let qrPayload: any = {
      paymentId,
      rentalRecordId,
      coworkingId,
      userId,
      accessCode,
      timestamp: new Date().toISOString(),
    };

    if (isMultiDay && dailyStart !== undefined && dailyEnd !== undefined) {
      // Для мульти-дневной аренды генерируем массив дней
      interface DayAccess {
        date: string;
        start: string;
        end: string;
      }
      
      const days: DayAccess[] = [];
      const startDate = new Date(timeStart);
      const endDate = new Date(timeEnd);

      const currentDate = new Date(startDate);
      while (currentDate <= endDate) {
        days.push({
          date: currentDate.toISOString().split('T')[0],
          start: `${String(dailyStart).padStart(2, '0')}:00`,
          end: `${String(dailyEnd).padStart(2, '0')}:00`,
        });
        currentDate.setDate(currentDate.getDate() + 1);
      }

      qrPayload.days = days;
    } else {
      // Для обычной аренды оставляем timeStart и timeEnd
      qrPayload.timeStart = timeStart;
      qrPayload.timeEnd = timeEnd;
    }

    const signature = crypto
      .createHmac('sha256', process.env.QR_CODE_SECRET || 'default-secret')
      .update(JSON.stringify(qrPayload))
      .digest('hex');

    const result = JSON.stringify({ ...qrPayload, signature });

    this.logger.debug('Данные QR-кода сгенерированы', {
      paymentId,
      dataLength: result.length,
      daysCount: qrPayload.days?.length || 0,
    });

    return result;
  }
}
