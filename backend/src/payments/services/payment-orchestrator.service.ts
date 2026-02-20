import {
  Injectable,
  BadRequestException,
  ForbiddenException,
  NotFoundException,
  InternalServerErrorException,
  Inject,
} from '@nestjs/common';
import { PaymentGateway } from '../gateways/payment-gateway.interface';
import { PaymentRepository } from '../repositories/payment.repository';
import { RentalRepository } from '../repositories/rental.repository';
import { CoworkingRepository } from '../../coworkings/coworking.repository';
import { UserRepository } from '../../repositories/user.repository';
import { QrCodeService } from '../../qr-codes/qr-code.service';
import { AvailabilityService } from './availability.service';
import { ReceiptService } from './receipt.service';
import { GoogleCalendarIntegrationService } from './google-calendar-integration.service';
import { NotificationOrchestratorService } from './notification-orchestrator.service';
import { MultiDayExtensionService } from './multi-day-extension.service';
import { GoogleCalendarEventRepository } from '../../google-calendar/google-calendar-event.repository';
import { PinoLogger } from 'nestjs-pino';
import {
  CreatePaymentDto,
  CreateMultiDayRentalDto,
  ExpandBackwardRentalDto,
  ExtendRentalDto,
  ExtendRentalForDayDto,
  ExpandBackwardRentalForDayDto,
} from '../../dto/payments.dto';

@Injectable()
export class PaymentOrchestratorService {
  constructor(
    @Inject('PAYMENT_GATEWAY') private readonly paymentGateway: PaymentGateway,
    private readonly paymentRepository: PaymentRepository,
    private readonly rentalRepository: RentalRepository,
    private readonly coworkingRepository: CoworkingRepository,
    private readonly userRepository: UserRepository,
    private readonly qrCodeService: QrCodeService,
    private readonly availabilityService: AvailabilityService,
    private readonly receiptService: ReceiptService,
    private readonly googleCalendarIntegration: GoogleCalendarIntegrationService,
    private readonly notificationOrchestrator: NotificationOrchestratorService,
    private readonly multiDayExtension: MultiDayExtensionService,
    private readonly googleCalendarEventRepo: GoogleCalendarEventRepository,
    private readonly logger: PinoLogger,
  ) {
    this.logger.setContext(PaymentOrchestratorService.name);
  }

  async createPayment(
    userId: string,
    dto: CreatePaymentDto,
    coworkingId: number,
  ): Promise<{ confirmationUrl?: string; paymentId: string }> {
    const maxDate = new Date();
    maxDate.setDate(maxDate.getDate() + 30);
    maxDate.setHours(0, 0, 0, 0);
    if (new Date(dto.timeStart) > maxDate) {
      throw new BadRequestException(
        'Нельзя арендовать более чем на 30 дней вперёд',
      );
    }
    if (new Date(dto.timeEnd) > maxDate) {
      throw new BadRequestException(
        'Нельзя арендовать более чем на 30 дней вперёд',
      );
    }

    this.logger.info('Создание платежа', {
      userId,
      coworkingId,
      timeStart: dto.timeStart,
      timeEnd: dto.timeEnd,
    });

    const frontendUrl = process.env.FRONTEND_URL;
    if (!frontendUrl) {
      throw new InternalServerErrorException('FRONTEND_URL is not configured');
    }

    await this.cleanupPendingRental(userId, coworkingId);

    const [coworking, user] = await Promise.all([
      this.coworkingRepository.getCoworkingByIdWithPicture(coworkingId),
      this.userRepository.getUserById(userId),
    ]);

    if (!coworking) throw new NotFoundException('Коворкинг не найден');
    if (coworking.status !== true)
      throw new ForbiddenException('Коворкинг закрыт на текущий момент');
    if (!user) throw new NotFoundException('Пользователь не найден');
    if (!user.isActivated)
      throw new ForbiddenException('Почта не активирована');

    const availability = await this.availabilityService.checkAvailability(
      coworkingId,
      dto.timeStart,
      dto.timeEnd,
    );
    if (!availability.availableSlots.length) {
      throw new BadRequestException('Выбранное время недоступно');
    }

    const existingRental =
      await this.rentalRepository.findExistingRentalForMerge(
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
        Math.min(existingRental.time_start.getTime(), dto.timeStart.getTime()),
      );
      newTimeEnd = new Date(
        Math.max(existingRental.time_end.getTime(), dto.timeEnd.getTime()),
      );

      const availabilityWithExclusion =
        await this.availabilityService.checkAvailability(
          coworkingId,
          newTimeStart,
          newTimeEnd,
          existingRental.id,
        );
      if (!availabilityWithExclusion.availableSlots.length) {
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
        amount,
      });
    } else {
      amount = this.calculatePaymentAmount(
        coworking.price,
        dto.timeStart,
        dto.timeEnd,
      );
      rentalRecord = await this.rentalRepository.createRentalRecord(
        userId,
        coworkingId,
        dto,
      );
      rentalRecordId = rentalRecord.id;
    }

    const paymentResponse = await this.paymentGateway.createPayment({
      amount,
      description: `Аренда коворкинга "${coworking.name}" ${dto.dateOfRent.toLocaleDateString('ru-RU')} (${dto.timeStart.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })} - ${dto.timeEnd.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}), User: ${userId}`,
      customerEmail: user.email,
      metadata: isMerge
        ? {
            type: 'merge',
            rentalId: rentalRecordId,
            newTimeStart,
            newTimeEnd,
            previousTimeStart: existingRental.time_start,
            previousTimeEnd: existingRental.time_end,
          }
        : {
            userId,
            dateOfRent: dto.dateOfRent,
            timeStart: dto.timeStart,
            timeEnd: dto.timeEnd,
          },
      returnUrl: frontendUrl + '/rentals',
    });

    const accessCode = this.qrCodeService.generateAccessCode(
      paymentResponse.id,
      rentalRecordId,
      isMerge ? newTimeStart : dto.timeStart,
      isMerge ? newTimeEnd : dto.timeEnd,
    );
    const qrCodeData = this.qrCodeService.generateQRCodeData(
      paymentResponse.id,
      rentalRecordId,
      coworkingId,
      userId,
      accessCode,
      isMerge ? newTimeStart : dto.timeStart,
      isMerge ? newTimeEnd : dto.timeEnd,
    );

    const createdPayment = await this.paymentRepository.createPaymentRecord(
      rentalRecordId,
      paymentResponse.id,
      paymentResponse.status,
      amount,
      qrCodeData,
      accessCode,
      isMerge
        ? {
            type: 'merge',
            rentalId: rentalRecordId,
            newTimeStart,
            newTimeEnd,
            previousTimeStart: existingRental.time_start,
            previousTimeEnd: existingRental.time_end,
          }
        : (undefined as any),
    );

    if (isMerge) {
      await this.rentalRepository.updateTimeRange(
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

      await this.googleCalendarIntegration.findAndDeleteAllEvents(
        rentalRecordId,
        userId,
      );
    }

    if (paymentResponse.status === 'succeeded') {
      await this.handleSuccessfulPayment(createdPayment);
      await this.receiptService.createReceipt(paymentResponse.id).catch((err) =>
        this.logger.error('Ошибка создания чека', {
          paymentId: paymentResponse.id,
          error: err.message,
        }),
      );
    }

    const rental = isMerge
      ? await this.rentalRepository.findById(rentalRecordId)
      : rentalRecord;
    await this.notificationOrchestrator.sendImmediateIfNeeded(rental);

    return {
      confirmationUrl: paymentResponse.confirmationUrl,
      paymentId: paymentResponse.id,
    };
  }

  async createMultiDayRental(
    userId: string,
    dto: CreateMultiDayRentalDto,
    coworkingId: number,
  ): Promise<{ confirmationUrl?: string; paymentId: string }> {
    const MAX_MULTI_DAY_RENTAL = 14;
    const CANCELLATION_FEE_PERCENT = 10;

    if (dto.dates.length > MAX_MULTI_DAY_RENTAL) {
      throw new BadRequestException(
        `Максимальная длительность аренды — ${MAX_MULTI_DAY_RENTAL} дней`,
      );
    }

    if (dto.dates.length === 0) {
      throw new BadRequestException('Массив дат не может быть пустым');
    }

    if (dto.timeStart >= dto.timeEnd) {
      throw new BadRequestException(
        'Время начала должно быть раньше времени окончания',
      );
    }

    const maxDate = new Date();
    maxDate.setDate(maxDate.getDate() + 30);
    maxDate.setHours(0, 0, 0, 0);

    for (const date of dto.dates) {
      if (new Date(date) > maxDate) {
        throw new BadRequestException(
          'Нельзя арендовать более чем на 30 дней вперёд',
        );
      }
    }

    this.logger.info('Создание мульти-дневной аренды', {
      userId,
      coworkingId,
      datesCount: dto.dates.length,
      timeStart: dto.timeStart,
      timeEnd: dto.timeEnd,
    });

    const frontendUrl = process.env.FRONTEND_URL;
    if (!frontendUrl) {
      throw new InternalServerErrorException('FRONTEND_URL is not configured');
    }

    await this.cleanupPendingRental(userId, coworkingId);

    const [coworking, user] = await Promise.all([
      this.coworkingRepository.getCoworkingByIdWithPicture(coworkingId),
      this.userRepository.getUserById(userId),
    ]);

    if (!coworking) throw new NotFoundException('Коворкинг не найден');
    if (coworking.status !== true)
      throw new ForbiddenException('Коворкинг закрыт на текущий момент');
    if (!user) throw new NotFoundException('Пользователь не найден');
    if (!user.isActivated)
      throw new ForbiddenException('Почта не активирована');

    const availability = await this.availabilityService.checkAvailabilityForDateRange(
      coworkingId,
      dto.dates,
      dto.timeStart,
      dto.timeEnd,
    );

    if (!availability.available) {
      throw new BadRequestException(
        `Выбранное время недоступно для следующих дат: ${availability.conflictingDates.join(', ')}`,
      );
    }

    const workHours = availability.workHours;
    if (dto.timeStart < workHours.open || dto.timeEnd > workHours.close) {
      throw new BadRequestException(
        `Выбранное время выходит за рамки рабочего времени коворкинга (${workHours.open}:00 - ${workHours.close}:00)`,
      );
    }

    const totalDays = dto.dates.length;
    const hoursPerDay = dto.timeEnd - dto.timeStart;
    const totalHours = totalDays * hoursPerDay;
    const originalAmount = parseFloat((totalHours * coworking.price).toFixed(2));

    const refundDeadline = new Date(dto.dates[0]);
    refundDeadline.setDate(refundDeadline.getDate() - 2);
    refundDeadline.setHours(0, 0, 0, 0);

    const cancellationFee = parseFloat(
      (originalAmount * (CANCELLATION_FEE_PERCENT / 100)).toFixed(2),
    );

    this.logger.info('Параметры мульти-дневной аренды', {
      totalDays,
      hoursPerDay,
      totalHours,
      originalAmount,
      cancellationFee,
      refundDeadline,
    });

    const timeStart = new Date(dto.dates[0]);
    timeStart.setHours(dto.timeStart, 0, 0, 0);

    const lastDate = dto.dates[dto.dates.length - 1];
    const timeEnd = new Date(lastDate);
    timeEnd.setHours(dto.timeEnd, 0, 0, 0);

    const rentalRecord = await this.rentalRepository.createMultiDayRentalRecord(
      userId,
      coworkingId,
      timeStart,
      timeEnd,
      originalAmount,
      cancellationFee,
      refundDeadline,
    );

    const paymentResponse = await this.paymentGateway.createPayment({
      amount: originalAmount,
      description: `Аренда коворкинга "${coworking.name}" на ${totalDays} дн. (${timeStart.toLocaleDateString('ru-RU')} - ${timeEnd.toLocaleDateString('ru-RU')}), ежедневно ${dto.timeStart}:00-${dto.timeEnd}:00, User: ${userId}`,
      customerEmail: user.email,
      metadata: {
        type: 'multi_day',
        rentalId: rentalRecord.id,
        datesCount: totalDays,
        timeStart,
        timeEnd,
        userId,
        dailyStartHour: dto.timeStart,
        dailyEndHour: dto.timeEnd,
      },
      returnUrl: frontendUrl + '/rentals',
    });

    const accessCode = this.qrCodeService.generateAccessCode(
      paymentResponse.id,
      rentalRecord.id,
      timeStart,
      timeEnd,
    );
    const qrCodeData = this.qrCodeService.generateQRCodeData(
      paymentResponse.id,
      rentalRecord.id,
      coworkingId,
      userId,
      accessCode,
      timeStart,
      timeEnd,
      true, // isMultiDay
      dto.timeStart, // dailyStart
      dto.timeEnd,   // dailyEnd
    );

    await this.paymentRepository.createPaymentRecord(
      rentalRecord.id,
      paymentResponse.id,
      paymentResponse.status,
      originalAmount,
      qrCodeData,
      accessCode,
      {
        type: 'multi_day',
        rentalId: rentalRecord.id,
        datesCount: totalDays,
        timeStart,
        timeEnd,
        dailyStartHour: dto.timeStart, // Ежедневное время начала (час)
        dailyEndHour: dto.timeEnd,     // Ежедневное время окончания (час)
      },
    );

    if (paymentResponse.status === 'succeeded') {
      await this.handleMultiDayPayment(rentalRecord);
      await this.receiptService.createReceipt(paymentResponse.id).catch((err) =>
        this.logger.error('Ошибка создания чека', {
          paymentId: paymentResponse.id,
          error: err.message,
        }),
      );
    }

    await this.notificationOrchestrator.sendImmediateIfNeeded(rentalRecord);

    return {
      confirmationUrl: paymentResponse.confirmationUrl,
      paymentId: paymentResponse.id,
    };
  }

  private async handleMultiDayPayment(rental: any): Promise<void> {
    this.logger.info('Обработка успешного платежа мульти-дневной аренды', {
      rentalId: rental.id,
    });

    if (rental.status !== 'completed') {
      await this.rentalRepository.updateStatus(rental.id, 'completed');
      await this.googleCalendarIntegration.createEventForRental(rental);
    }

    await this.notificationOrchestrator.sendImmediateIfNeeded(rental);
  }

  private async cleanupPendingRental(
    userId: string,
    coworkingId: number,
  ): Promise<void> {
    const existingRental = await this.rentalRepository.findPendingRental(
      userId,
      coworkingId,
    );
    if (existingRental?.Payment?.length > 0) {
      for (const payment of existingRental.Payment) {
        try {
          const details = await this.paymentGateway.getPaymentDetails(
            payment.paymentId,
          );
          if (details.status === 'pending') {
            await this.paymentGateway.cancelPayment(payment.paymentId);
          }
        } catch (error) {
          this.logger.error('Ошибка отмены старого платежа', {
            paymentId: payment.paymentId,
            error: error.message,
          });
        }
      }
      await this.rentalRepository.delete(existingRental.id);
    }
  }

  async cancelPayment(
    userId: string,
    paymentId: string,
  ): Promise<{ message: string }> {
    this.logger.info('Отмена аренды', { userId, paymentId });

    const payment = await this.paymentRepository.findUserPayment(
      paymentId,
      userId,
    );
    if (!payment) {
      throw new NotFoundException('Платёж не найден');
    }

    const rental = payment.RentalRecord;
    this.validateCancellationTime(rental.date_of_rent);

    const succeededPayments = rental.Payment.filter(
      (p) => p.paymentStatus === 'succeeded',
    );

    for (const p of succeededPayments) {
      try {
        await this.paymentGateway.createRefund({
          paymentId: p.paymentId,
          amount: p.amount,
          customerEmail: rental.User.email,
          description: `Возврат за аренду коворкинга ${rental.Coworking.name}`,
        });

        await this.paymentRepository.updatePaymentStatus(p.id, 'refunded');

        await this.receiptService
          .createReceipt(p.paymentId, 'refund')
          .catch((err) =>
            this.logger.error('Ошибка создания чека возврата', {
              paymentId: p.id,
              error: err.message,
            }),
          );
      } catch (refundError) {
        this.logger.error('Ошибка выполнения возврата', {
          paymentId: p.paymentId,
          error: refundError.message,
        });
      }
    }

    await this.rentalRepository.updateStatus(rental.id, 'canceled');

    await this.googleCalendarIntegration.findAndDeleteAllEvents(rental.id, userId);

    return { message: 'Rental canceled successfully' };
  }

  async extendRental(
    userId: string,
    paymentId: string,
    dto: ExtendRentalDto,
  ): Promise<{ confirmationUrl?: string; paymentId: string }> {
    this.logger.info('Продление аренды', {
      userId,
      paymentId,
      newEndTime: dto.newEndTime,
    });

    const frontendUrl = process.env.FRONTEND_URL;
    if (!frontendUrl) {
      throw new InternalServerErrorException('FRONTEND_URL is not configured');
    }

    const rental = await this.rentalRepository.findRentalByPaymentId(
      paymentId,
      userId,
    );
    if (!rental) throw new NotFoundException('Аренда не найдена');
    if (['canceled', 'refunded'].includes(rental.status)) {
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
    if (!coworking) throw new NotFoundException('Коворкинг не найден');
    const closingHour = this.extractHour(coworking.closingTime);
    const newEndHour =
      dto.newEndTime.getHours() + dto.newEndTime.getMinutes() / 60;
    if (newEndHour > closingHour) {
      throw new BadRequestException(
        `Время окончания не может быть позже закрытия коворкинга (${closingHour}:00)`,
      );
    }

    const isAvailable =
      await this.availabilityService.checkAvailabilityForExtension(
        rental.coworkingId,
        rental.time_end,
        dto.newEndTime,
        rental.id,
      );
    if (!isAvailable)
      throw new BadRequestException('Выбранное время недоступно');

    const additionalHours =
      (dto.newEndTime.getTime() - rental.time_end.getTime()) / 3_600_000;
    const additionalAmount = parseFloat(
      (additionalHours * rental.Coworking.price).toFixed(2),
    );

    const paymentResponse = await this.paymentGateway.createPayment({
      amount: additionalAmount,
      description: `Продление аренды "${rental.Coworking.name}" до ${dto.newEndTime.toLocaleString('ru-RU')}`,
      customerEmail: rental.User.email,
      metadata: {
        type: 'extension',
        rentalId: rental.id,
        newEndTime: dto.newEndTime,
        originalTimeStart: rental.time_start,
      },
      returnUrl: frontendUrl + '/rentals',
    });

    const accessCode = this.qrCodeService.generateAccessCode(
      paymentResponse.id,
      rental.id,
      rental.time_start,
      dto.newEndTime,
    );
    const qrCodeData = this.qrCodeService.generateQRCodeData(
      paymentResponse.id,
      rental.id,
      rental.coworkingId,
      userId,
      accessCode,
      rental.time_start,
      dto.newEndTime,
    );

    const createdPayment = await this.paymentRepository.createPaymentRecord(
      rental.id,
      paymentResponse.id,
      paymentResponse.status,
      additionalAmount,
      qrCodeData,
      accessCode,
      {
        type: 'extension',
        rentalId: rental.id,
        newEndTime: dto.newEndTime,
        originalTimeStart: rental.time_start,
      } as any,
    );

    if (paymentResponse.status === 'succeeded') {
      await this.handleExtensionPayment(createdPayment);
      await this.receiptService.createReceipt(paymentResponse.id).catch((err) =>
        this.logger.error('Ошибка создания чека продления', {
          paymentId: paymentResponse.id,
          error: err.message,
        }),
      );
    }

    return {
      confirmationUrl: paymentResponse.confirmationUrl,
      paymentId: paymentResponse.id,
    };
  }

  async extendRentalForDay(
    userId: string,
    paymentId: string,
    dto: ExtendRentalForDayDto,
  ): Promise<{ confirmationUrl?: string; paymentId: string }> {
    this.logger.info('Продление конкретного дня мульти-аренды', {
      userId,
      paymentId,
      date: dto.date,
      newEndTime: dto.newEndTime,
    });

    const frontendUrl = process.env.FRONTEND_URL;
    if (!frontendUrl) {
      throw new InternalServerErrorException('FRONTEND_URL is not configured');
    }

    const rental = await this.rentalRepository.findRentalByPaymentId(
      paymentId,
      userId,
    );
    if (!rental) throw new NotFoundException('Аренда не найдена');
    if (!rental.isMultiDay) {
      throw new BadRequestException(
        'Метод extendRentalForDay предназначен только для мульти-дневной аренды',
      );
    }
    if (['canceled', 'refunded'].includes(rental.status)) {
      throw new BadRequestException('Нельзя продлить отменённую аренду');
    }

    // Извлекаем ежедневное время из metadata
    const metadata = rental.Payment?.[0]?.metadata as any;
    const dailyStartHour = metadata?.dailyStartHour ?? 0;
    const dailyEndHour = metadata?.dailyEndHour ?? 24;

    // Проверяем наличие previous продлений этого дня
    const dailyUpdates = metadata?.dailyUpdates || [];
    const dayUpdate = Array.isArray(dailyUpdates)
      ? dailyUpdates.find((u: any) => u.date.split('T')[0] === new Date(dto.date).toISOString().split('T')[0])
      : undefined;

    // Определяем текущее время окончания для этого дня (с учётом предыдущих продлений)
    const currentEndHour = dayUpdate?.newEnd ?? dailyEndHour;

    // Проверяем, что дата входит в диапазон аренды
    const rentalStartDate = new Date(rental.time_start);
    rentalStartDate.setHours(0, 0, 0, 0);
    const rentalEndDate = new Date(rental.time_end);
    rentalEndDate.setHours(0, 0, 0, 0);

    const targetDate = new Date(dto.date);
    targetDate.setHours(0, 0, 0, 0);

    if (targetDate < rentalStartDate || targetDate > rentalEndDate) {
      throw new BadRequestException(
        'Указанная дата не входит в диапазон аренды',
      );
    }

    // Проверяем что новое время не превышает время закрытия коворкинга
    const closingHour = this.extractHour(rental.Coworking.closingTime);
    const newEndHour = dto.newEndTime.getUTCHours() + 3 + dto.newEndTime.getUTCMinutes() / 60;
    if (newEndHour > closingHour) {
      throw new BadRequestException(
        `Время окончания не может быть позже закрытия коворкинга (${closingHour}:00)`,
      );
    }

    // Получаем текущее время окончания для этого дня
    const currentDayEnd = new Date(targetDate);
    currentDayEnd.setUTCHours(currentEndHour - 3, 0, 0, 0);

    // Проверяем, что новое время больше текущего
    if (dto.newEndTime <= currentDayEnd) {
      throw new BadRequestException(
        'Новое время окончания должно быть позже текущего',
      );
    }

    // Проверяем доступность времени для конкретного дня
    const isAvailable =
      await this.availabilityService.checkAvailabilityForDayExtension(
        rental.coworkingId,
        targetDate,
        currentEndHour,
        newEndHour,
        rental.id,
      );
    if (!isAvailable) {
      throw new BadRequestException('Выбранное время недоступно');
    }

    // Считаем доплату как разницу часов
    const additionalHours = newEndHour - currentEndHour;
    const additionalAmount = parseFloat(
      (additionalHours * rental.Coworking.price).toFixed(2),
    );

    this.logger.info('Расчёт доплаты продления дня', {
      rentalId: rental.id,
      currentEndHour,
      newEndHour,
      additionalHours,
      pricePerHour: rental.Coworking.price,
      additionalAmount,
    });

    const paymentResponse = await this.paymentGateway.createPayment({
      amount: additionalAmount,
      description: `Продление аренды "${rental.Coworking.name}" на ${targetDate.toLocaleDateString('ru-RU')} до ${dto.newEndTime.toLocaleString('ru-RU')}`,
      customerEmail: rental.User.email,
      metadata: {
        type: 'extension_day',
        rentalId: rental.id,
        date: targetDate.toISOString(),
        newEndTime: dto.newEndTime,
        dailyStartHour,
        dailyEndHour,
      },
      returnUrl: frontendUrl + '/rentals',
    });

    const accessCode = this.qrCodeService.generateAccessCode(
      paymentResponse.id,
      rental.id,
      rental.time_start,
      rental.time_end,
    );
    const qrCodeData = this.qrCodeService.generateQRCodeData(
      paymentResponse.id,
      rental.id,
      rental.coworkingId,
      userId,
      accessCode,
      rental.time_start,
      rental.time_end,
      true,
      dailyStartHour,
      dailyEndHour,
    );

    const createdPayment = await this.paymentRepository.createPaymentRecord(
      rental.id,
      paymentResponse.id,
      paymentResponse.status,
      additionalAmount,
      qrCodeData,
      accessCode,
      {
        type: 'extension_day',
        rentalId: rental.id,
        date: targetDate.toISOString(),
        newEndTime: dto.newEndTime,
        dailyStartHour,
        dailyEndHour,
      },
    );

    if (paymentResponse.status === 'succeeded') {
      await this.handleMultiDayExtensionPayment(createdPayment);
      await this.receiptService.createReceipt(paymentResponse.id).catch((err) =>
        this.logger.error('Ошибка создания чека продления дня', {
          paymentId: paymentResponse.id,
          error: err.message,
        }),
      );
    }

    return {
      confirmationUrl: paymentResponse.confirmationUrl,
      paymentId: paymentResponse.id,
    };
  }

  async expandBackwardRental(
    userId: string,
    paymentId: string,
    dto: ExpandBackwardRentalDto,
  ): Promise<{ confirmationUrl?: string; paymentId: string }> {
    this.logger.info('Расширение аренды назад', {
      userId,
      paymentId,
      newStartTime: dto.newStartTime,
    });

    const frontendUrl = process.env.FRONTEND_URL;
    if (!frontendUrl) {
      throw new InternalServerErrorException('FRONTEND_URL is not configured');
    }

    const rental = await this.rentalRepository.findRentalByPaymentId(
      paymentId,
      userId,
    );
    if (!rental) throw new NotFoundException('Аренда не найдена');

    if (['canceled', 'refunded'].includes(rental.status)) {
      throw new BadRequestException('Нельзя расширить отменённую аренду');
    }
    if (rental.status !== 'completed') {
      throw new BadRequestException('Аренда не активна');
    }

    const now = new Date();
    this.logger.debug('Проверка времени начала', {
      timeStart: rental.time_start,
      now,
    });
    if (rental.time_start <= now) {
      this.logger.warn('Попытка расширить уже начавшуюся аренду', {
        timeStart: rental.time_start,
        now,
      });
      throw new BadRequestException(
        'Нельзя расширить назад уже начавшуюся аренду',
      );
    }

    const newStart = new Date(dto.newStartTime);
    const currentStart = rental.time_start;
    const currentEnd = rental.time_end;

    this.logger.debug('Сравнение newStart и currentStart', {
      newStart,
      currentStart,
    });
    if (newStart >= currentStart) {
      throw new BadRequestException(
        'Новое время начала должно быть раньше текущего',
      );
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    this.logger.debug('Проверка newStart < today', { newStart, today });
    if (newStart < today) {
      throw new BadRequestException('Нельзя установить время начала в прошлом');
    }

    const coworking = await this.coworkingRepository.getCoworkingByIdTime(
      rental.coworkingId,
    );
    if (!coworking) {
      throw new NotFoundException('Коворкинг не найден');
    }
    const openingHour = this.extractHour(coworking.openingTime);
    const newStartHour = newStart.getHours() + newStart.getMinutes() / 60;
    this.logger.debug('Проверка часа открытия', { newStartHour, openingHour });
    if (newStartHour < openingHour) {
      throw new BadRequestException(
        `Время начала не может быть раньше открытия коворкинга (${openingHour}:00)`,
      );
    }

    this.logger.debug('Проверка доступности интервала', {
      newStart,
      currentStart,
      excludeRentalId: rental.id,
    });
    const isAvailable =
      await this.availabilityService.checkAvailabilityForExtension(
        rental.coworkingId,
        newStart,
        currentStart,
        rental.id,
      );
    this.logger.debug('Результат checkAvailabilityForExtension', {
      isAvailable,
    });
    if (!isAvailable) {
      throw new BadRequestException('Выбранное время недоступно');
    }

    const additionalHours =
      (currentStart.getTime() - newStart.getTime()) / 3_600_000;
    const additionalAmount = parseFloat(
      (additionalHours * rental.Coworking.price).toFixed(2),
    );

    if (additionalAmount <= 0) {
      throw new BadRequestException(
        'Сумма дополнительной оплаты должна быть больше нуля. Возможно, выбран слишком маленький интервал.',
      );
    }

    let paymentResponse;
    try {
      paymentResponse = await this.paymentGateway.createPayment({
        amount: additionalAmount,
        description: `Расширение аренды "${coworking.name}" с ${newStart.toLocaleString('ru-RU')}`,
        customerEmail: rental.User.email,
        metadata: {
          type: 'expand_backward',
          rentalId: rental.id,
          newStartTime: newStart,
          originalStartTime: currentStart,
          originalEndTime: currentEnd,
        },
        returnUrl: frontendUrl + '/rentals',
      });
    } catch (error) {
      this.logger.error({
        msg: 'Payment gateway error in expandBackwardRental',
        requestData: {
          amount: additionalAmount,
          description: `Расширение аренды "${coworking.name}" с ${newStart.toLocaleString('ru-RU')}`,
          customerEmail: rental.User.email,
          metadata: {
            type: 'expand_backward',
            rentalId: rental.id,
            newStartTime: newStart,
            originalStartTime: currentStart,
            originalEndTime: currentEnd,
          },
          returnUrl: frontendUrl + '/rentals',
        },
        error: {
          message: error.message,
          responseData: error.response?.data,
          status: error.response?.status,
          headers: error.response?.headers,
        },
      });
      throw new InternalServerErrorException(
        `Ошибка платежного шлюза: ${error.response?.data?.description || error.message}`,
      );
    }

    const accessCode = this.qrCodeService.generateAccessCode(
      paymentResponse.id,
      rental.id,
      newStart,
      currentEnd,
    );
    const qrCodeData = this.qrCodeService.generateQRCodeData(
      paymentResponse.id,
      rental.id,
      rental.coworkingId,
      userId,
      accessCode,
      newStart,
      currentEnd,
    );

    const createdPayment = await this.paymentRepository.createPaymentRecord(
      rental.id,
      paymentResponse.id,
      paymentResponse.status,
      additionalAmount,
      qrCodeData,
      accessCode,
      {
        type: 'expand_backward',
        rentalId: rental.id,
        newStartTime: newStart,
        originalStartTime: currentStart,
        originalEndTime: currentEnd,
      },
    );

    if (paymentResponse.status === 'succeeded') {
      await this.handleExpandBackwardPayment(createdPayment);
      await this.receiptService.createReceipt(paymentResponse.id).catch((err) =>
        this.logger.error('Ошибка создания чека', {
          paymentId: paymentResponse.id,
          error: err.message,
        }),
      );
    }

    return {
      confirmationUrl: paymentResponse.confirmationUrl,
      paymentId: paymentResponse.id,
    };
  }

  async expandBackwardRentalForDay(
    userId: string,
    paymentId: string,
    dto: ExpandBackwardRentalForDayDto,
  ): Promise<{ confirmationUrl?: string; paymentId: string }> {
    this.logger.info('Расширение конкретного дня мульти-аренды назад', {
      userId,
      paymentId,
      date: dto.date,
      newStartTime: dto.newStartTime,
    });

    const frontendUrl = process.env.FRONTEND_URL;
    if (!frontendUrl) {
      throw new InternalServerErrorException('FRONTEND_URL is not configured');
    }

    const rental = await this.rentalRepository.findRentalByPaymentId(
      paymentId,
      userId,
    );
    if (!rental) throw new NotFoundException('Аренда не найдена');
    if (!rental.isMultiDay) {
      throw new BadRequestException(
        'Метод expandBackwardRentalForDay предназначен только для мульти-дневной аренды',
      );
    }
    if (['canceled', 'refunded'].includes(rental.status)) {
      throw new BadRequestException('Нельзя расширить отменённую аренду');
    }

    // Извлекаем ежедневное время из metadata
    const metadata = rental.Payment?.[0]?.metadata as any;
    const dailyStartHour = metadata?.dailyStartHour ?? 0;
    const dailyEndHour = metadata?.dailyEndHour ?? 24;

    // Проверяем наличие previous расширений этого дня
    const dailyUpdates = metadata?.dailyUpdates || [];
    const dayUpdate = Array.isArray(dailyUpdates)
      ? dailyUpdates.find((u: any) => u.date.split('T')[0] === new Date(dto.date).toISOString().split('T')[0])
      : undefined;

    // Определяем текущее время начала для этого дня (с учётом предыдущих расширений)
    const currentStartHour = dayUpdate?.newStart ?? dailyStartHour;

    // Проверяем, что дата входит в диапазон аренды
    const rentalStartDate = new Date(rental.time_start);
    rentalStartDate.setHours(0, 0, 0, 0);
    const rentalEndDate = new Date(rental.time_end);
    rentalEndDate.setHours(0, 0, 0, 0);

    const targetDate = new Date(dto.date);
    targetDate.setHours(0, 0, 0, 0);

    if (targetDate < rentalStartDate || targetDate > rentalEndDate) {
      throw new BadRequestException(
        'Указанная дата не входит в диапазон аренды',
      );
    }

    // Проверяем что новое время не раньше времени открытия коворкинга
    const openingHour = this.extractHour(rental.Coworking.openingTime);
    const newStartHour = dto.newStartTime.getUTCHours() + 3 + dto.newStartTime.getUTCMinutes() / 60;
    if (newStartHour < openingHour) {
      throw new BadRequestException(
        `Время начала не может быть раньше открытия коворкинга (${openingHour}:00)`,
      );
    }

    // Получаем текущее время начала для этого дня
    const currentDayStart = new Date(targetDate);
    currentDayStart.setUTCHours(currentStartHour - 3, 0, 0, 0);

    // Проверяем, что новое время раньше текущего
    if (dto.newStartTime >= currentDayStart) {
      throw new BadRequestException(
        'Новое время начала должно быть раньше текущего',
      );
    }

    // Проверяем, что дата не в прошлом (для уже начавшихся дней нельзя расширять назад)
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    if (targetDate < today) {
      throw new BadRequestException(
        'Нельзя расширить назад день, который уже прошёл',
      );
    }

    // Проверяем доступность времени для конкретного дня
    const isAvailable =
      await this.availabilityService.checkAvailabilityForDayExtension(
        rental.coworkingId,
        targetDate,
        newStartHour,
        currentStartHour,
        rental.id,
      );
    if (!isAvailable) {
      throw new BadRequestException('Выбранное время недоступно');
    }

    // Считаем доплату как разницу часов
    const additionalHours = currentStartHour - newStartHour;
    const additionalAmount = parseFloat(
      (additionalHours * rental.Coworking.price).toFixed(2),
    );

    this.logger.info('Расчёт доплаты расширения дня назад', {
      rentalId: rental.id,
      currentStartHour,
      newStartHour,
      additionalHours,
      pricePerHour: rental.Coworking.price,
      additionalAmount,
    });

    if (additionalAmount <= 0) {
      throw new BadRequestException(
        'Сумма дополнительной оплаты должна быть больше нуля',
      );
    }

    const paymentResponse = await this.paymentGateway.createPayment({
      amount: additionalAmount,
      description: `Расширение аренды "${rental.Coworking.name}" на ${targetDate.toLocaleDateString('ru-RU')} с ${dto.newStartTime.toLocaleString('ru-RU')}`,
      customerEmail: rental.User.email,
      metadata: {
        type: 'expand_backward_day',
        rentalId: rental.id,
        date: targetDate.toISOString(),
        newStartTime: dto.newStartTime,
        dailyStartHour,
        dailyEndHour,
      },
      returnUrl: frontendUrl + '/rentals',
    });

    const accessCode = this.qrCodeService.generateAccessCode(
      paymentResponse.id,
      rental.id,
      rental.time_start,
      rental.time_end,
    );
    const qrCodeData = this.qrCodeService.generateQRCodeData(
      paymentResponse.id,
      rental.id,
      rental.coworkingId,
      userId,
      accessCode,
      rental.time_start,
      rental.time_end,
      true,
      dailyStartHour,
      dailyEndHour,
    );

    const createdPayment = await this.paymentRepository.createPaymentRecord(
      rental.id,
      paymentResponse.id,
      paymentResponse.status,
      additionalAmount,
      qrCodeData,
      accessCode,
      {
        type: 'expand_backward_day',
        rentalId: rental.id,
        date: targetDate.toISOString(),
        newStartTime: dto.newStartTime,
        dailyStartHour,
        dailyEndHour,
      },
    );

    if (paymentResponse.status === 'succeeded') {
      await this.handleMultiDayExpandBackwardPayment(createdPayment);
      await this.receiptService.createReceipt(paymentResponse.id).catch((err) =>
        this.logger.error('Ошибка создания чека расширения дня', {
          paymentId: paymentResponse.id,
          error: err.message,
        }),
      );
    }

    return {
      confirmationUrl: paymentResponse.confirmationUrl,
      paymentId: paymentResponse.id,
    };
  }

  async processPaymentStatus(payment: any, status: string): Promise<void> {
    this.logger.debug('Обработка статуса платежа', {
      paymentId: payment.id,
      status,
    });

    switch (status) {
      case 'succeeded':
        if (payment.metadata?.type === 'expand_backward') {
          await this.handleExpandBackwardPayment(payment);
        } else if (payment.metadata?.type === 'expand_backward_day') {
          // Извлекаем данные и вызываем MultiDayExtensionService
          const { rentalId, date, newStartHour } = payment.metadata;
          await this.multiDayExtension.handleMultiDayExpandBackwardPayment(
            payment.paymentId,
            rentalId,
            date,
            newStartHour,
          );
        } else if (
          payment.metadata?.type === 'extension' ||
          payment.metadata?.type === 'merge'
        ) {
          await this.handleExtensionPayment(payment);
        } else if (payment.metadata?.type === 'extension_day') {
          // Извлекаем данные и вызываем MultiDayExtensionService
          const { rentalId, date, newEndHour } = payment.metadata;
          await this.multiDayExtension.handleMultiDayExtensionPayment(
            payment.paymentId,
            rentalId,
            date,
            newEndHour,
          );
        } else {
          await this.handleSuccessfulPayment(payment);
        }
        break;
      case 'canceled':
      case 'failed':
        await this.paymentRepository.updatePaymentStatus(payment.id, status);
        break;
      default:
        break;
    }
  }

  private async handleSuccessfulPayment(payment: any): Promise<void> {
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
    }

    await this.receiptService.createReceipt(payment.paymentId).catch((err) =>
      this.logger.error('Ошибка создания чека', {
        paymentId: payment.id,
        error: err.message,
      }),
    );

    this.logger.info('Проверка условия для создания события', {
      rentalRecordId: payment.RentalRecord?.id,
      rentalStatus: payment.RentalRecord?.status,
      isMultiDay: payment.RentalRecord?.isMultiDay,
    });

    if (
      payment.RentalRecord?.id &&
      payment.RentalRecord.status !== 'completed'
    ) {
      await this.rentalRepository.updateStatus(
        payment.RentalRecord.id,
        'completed',
      );
      
      this.logger.info('Вызов createEventForRental', {
        rentalId: payment.RentalRecord.id,
        isMultiDay: payment.RentalRecord.isMultiDay,
        timeStart: payment.RentalRecord.time_start,
        timeEnd: payment.RentalRecord.time_end,
      });
      
      await this.googleCalendarIntegration.createEventForRental(
        payment.RentalRecord,
      );
    }

    await this.notificationOrchestrator.sendImmediateIfNeeded(
      payment.RentalRecord,
    );
  }

  private async handleExtensionPayment(payment: any): Promise<void> {
    this.logger.info('Обработка успешного платежа продления/объединения', {
      paymentId: payment.id,
      metadata: payment.metadata,
    });

    const {
      rentalId,
      newEndTime,
      newTimeStart,
      newTimeEnd,
      originalTimeStart,
    } = payment.metadata;
    if (!rentalId) {
      this.logger.error('Некорректные метаданные', { paymentId: payment.id });
      return;
    }

    const rental = await this.rentalRepository.findById(rentalId);
    if (!rental) {
      this.logger.error('Аренда не найдена', { rentalId });
      return;
    }

    const sortedPayments = rental.Payment.sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
    );
    const latestPayment = sortedPayments[0];
    if (latestPayment.id !== payment.id) {
      this.logger.warn('Платёж не последний, пропускаем обновление времени', {
        paymentId: payment.id,
      });
      if (!payment.receiptId) {
        await this.receiptService
          .createReceipt(payment.paymentId)
          .catch((err) =>
            this.logger.error('Ошибка создания чека', {
              paymentId: payment.id,
              error: err.message,
            }),
          );
      }
      return;
    }

    let updatedStart: Date, updatedEnd: Date;
    if (newTimeStart && newTimeEnd) {
      updatedStart = new Date(newTimeStart);
      updatedEnd = new Date(newTimeEnd);
    } else if (newEndTime) {
      updatedStart = originalTimeStart
        ? new Date(originalTimeStart)
        : rental.time_start;
      updatedEnd = new Date(newEndTime);
    } else {
      this.logger.error('Не указаны новые границы аренды', {
        paymentId: payment.id,
      });
      return;
    }

    await this.rentalRepository.updateTimeRange(
      rentalId,
      updatedStart,
      updatedEnd,
    );

    const updatedRental = await this.rentalRepository.findById(rentalId);
    const primaryPayment = updatedRental.Payment.sort(
      (a, b) => a.createdAt.getTime() - b.createdAt.getTime(),
    )[0];
    if (primaryPayment) {
      const newAccessCode = this.qrCodeService.generateAccessCode(
        primaryPayment.paymentId,
        rentalId,
        updatedRental.time_start,
        updatedRental.time_end,
      );
      const newQrCodeData = this.qrCodeService.generateQRCodeData(
        primaryPayment.paymentId,
        rentalId,
        updatedRental.coworkingId,
        updatedRental.userId,
        newAccessCode,
        updatedRental.time_start,
        updatedRental.time_end,
      );
      await this.paymentRepository.updateQRCodeData(
        primaryPayment.id,
        newQrCodeData,
        newAccessCode,
      );
    }

    const calendarEvent =
      await this.googleCalendarEventRepo.findByRentalRecordId(rentalId);
    if (calendarEvent) {
      await this.googleCalendarIntegration.updateEventForRental(
        rentalId,
        rental.userId,
        calendarEvent.googleEventId,
        updatedRental.time_start,
        updatedRental.time_end,
      );
    }

    if (!payment.receiptId) {
      await this.receiptService.createReceipt(payment.paymentId).catch((err) =>
        this.logger.error('Ошибка создания чека', {
          paymentId: payment.id,
          error: err.message,
        }),
      );
    }

    await this.notificationOrchestrator.sendImmediateIfNeeded(rental);
  }

  private async handleExpandBackwardPayment(payment: any): Promise<void> {
    this.logger.info('Обработка успешного платежа расширения назад', {
      paymentId: payment.id,
      metadata: payment.metadata,
    });

    const { rentalId, newStartTime, originalStartTime, originalEndTime } =
      payment.metadata;
    if (!rentalId) {
      this.logger.error('Некорректные метаданные', { paymentId: payment.id });
      return;
    }

    const rental = await this.rentalRepository.findById(rentalId);
    if (!rental) {
      this.logger.error('Аренда не найдена', { rentalId });
      return;
    }

    const sortedPayments = rental.Payment.sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
    );
    const latestPayment = sortedPayments[0];
    if (latestPayment.id !== payment.id) {
      this.logger.warn('Платёж не последний, пропускаем обновление времени', {
        paymentId: payment.id,
      });
      if (!payment.receiptId) {
        await this.receiptService
          .createReceipt(payment.paymentId)
          .catch((err) =>
            this.logger.error('Ошибка создания чека', {
              paymentId: payment.id,
              error: err.message,
            }),
          );
      }
      return;
    }

    await this.rentalRepository.updateTimeRange(
      rentalId,
      newStartTime,
      originalEndTime,
    );

    const updatedRental = await this.rentalRepository.findById(rentalId);
    const primaryPayment = updatedRental.Payment.sort(
      (a, b) => a.createdAt.getTime() - b.createdAt.getTime(),
    )[0];
    if (primaryPayment) {
      const newAccessCode = this.qrCodeService.generateAccessCode(
        primaryPayment.paymentId,
        rentalId,
        updatedRental.time_start,
        updatedRental.time_end,
      );
      const newQrCodeData = this.qrCodeService.generateQRCodeData(
        primaryPayment.paymentId,
        rentalId,
        updatedRental.coworkingId,
        updatedRental.userId,
        newAccessCode,
        updatedRental.time_start,
        updatedRental.time_end,
      );
      await this.paymentRepository.updateQRCodeData(
        primaryPayment.id,
        newQrCodeData,
        newAccessCode,
      );
    }

    const calendarEvent =
      await this.googleCalendarEventRepo.findByRentalRecordId(rentalId);
    if (calendarEvent) {
      await this.googleCalendarIntegration.updateEventForRental(
        rentalId,
        rental.userId,
        calendarEvent.googleEventId,
        updatedRental.time_start,
        updatedRental.time_end,
      );
    }

    if (!payment.receiptId) {
      await this.receiptService.createReceipt(payment.paymentId).catch((err) =>
        this.logger.error('Ошибка создания чека', {
          paymentId: payment.id,
          error: err.message,
        }),
      );
    }

    await this.notificationOrchestrator.sendImmediateIfNeeded(rental);
  }

  private async handleMultiDayExtensionPayment(payment: any): Promise<void> {
    this.logger.info('Обработка успешного платежа продления дня мульти-аренды', {
      paymentId: payment.id,
      metadata: payment.metadata,
    });

    const { rentalId, date, newEndTime, dailyStartHour, dailyEndHour } =
      payment.metadata;
    if (!rentalId || !date || !newEndTime) {
      this.logger.error('Некорректные метаданные', { paymentId: payment.id });
      return;
    }

    const rental = await this.rentalRepository.findById(rentalId);
    if (!rental) {
      this.logger.error('Аренда не найдена', { rentalId });
      return;
    }

    // Проверяем, что это последний платёж
    const sortedPayments = rental.Payment.sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
    );
    const latestPayment = sortedPayments[0];
    if (latestPayment.id !== payment.id) {
      this.logger.warn('Платёж не последний, пропускаем обновление времени', {
        paymentId: payment.id,
      });
      if (!payment.receiptId) {
        await this.receiptService
          .createReceipt(payment.paymentId)
          .catch((err) =>
            this.logger.error('Ошибка создания чека', {
              paymentId: payment.id,
              error: err.message,
            }),
          );
      }
      return;
    }

    // Получаем текущие dailyUpdates из metadata первого платежа
    const primaryPayment = rental.Payment[0];
    const baseMetadata = (primaryPayment.metadata as any) || {};
    const dailyUpdates: Array<{
      date: string;
      newStart?: number;
      newEnd?: number;
    }> = baseMetadata.dailyUpdates || [];

    // Добавляем обновление для этого дня
    const targetDateStr = new Date(date).toISOString().split('T')[0];
    const existingUpdateIndex = dailyUpdates.findIndex(
      (u) => u.date.split('T')[0] === targetDateStr,
    );

    if (existingUpdateIndex >= 0) {
      dailyUpdates[existingUpdateIndex].newEnd = dailyEndHour;
    } else {
      // Сохраняем дату в формате YYYY-MM-DD (без времени)
      dailyUpdates.push({ date: targetDateStr, newEnd: dailyEndHour });
    }

    // Обновляем metadata первого платежа
    await this.paymentRepository.updateMetadata(primaryPayment.id, {
      ...baseMetadata,
      dailyUpdates,
    });

    // Обновляем Google Calendar для конкретного дня
    const calendarEvent =
      await this.googleCalendarEventRepo.findByRentalRecordId(rentalId);
    if (calendarEvent && calendarEvent.allEventIds) {
      const eventIds = calendarEvent.allEventIds as string[];
      const targetDayIndex = eventIds.findIndex((_, idx) => {
        const dayDate = new Date(rental.time_start);
        dayDate.setDate(dayDate.getDate() + idx);
        return dayDate.toISOString().split('T')[0] === targetDateStr;
      });

      if (targetDayIndex >= 0 && targetDayIndex < eventIds.length) {
        const dayStart = new Date(rental.time_start);
        dayStart.setDate(dayStart.getDate() + targetDayIndex);
        dayStart.setUTCHours(dailyStartHour - 3, 0, 0, 0);

        await this.googleCalendarIntegration.updateEventForRental(
          rentalId,
          rental.userId,
          eventIds[targetDayIndex],
          dayStart,
          newEndTime,
        );
      }
    }

    if (!payment.receiptId) {
      await this.receiptService.createReceipt(payment.paymentId).catch((err) =>
        this.logger.error('Ошибка создания чека', {
          paymentId: payment.id,
          error: err.message,
        }),
      );
    }

    await this.notificationOrchestrator.sendImmediateIfNeeded(rental);
  }

  private async handleMultiDayExpandBackwardPayment(payment: any): Promise<void> {
    this.logger.info(
      'Обработка успешного платежа расширения дня назад мульти-аренды',
      { paymentId: payment.id, metadata: payment.metadata },
    );

    const { rentalId, date, newStartTime, dailyStartHour, dailyEndHour } =
      payment.metadata;
    if (!rentalId || !date || !newStartTime) {
      this.logger.error('Некорректные метаданные', { paymentId: payment.id });
      return;
    }

    const rental = await this.rentalRepository.findById(rentalId);
    if (!rental) {
      this.logger.error('Аренда не найдена', { rentalId });
      return;
    }

    // Проверяем, что это последний платёж
    const sortedPayments = rental.Payment.sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
    );
    const latestPayment = sortedPayments[0];
    if (latestPayment.id !== payment.id) {
      this.logger.warn('Платёж не последний, пропускаем обновление времени', {
        paymentId: payment.id,
      });
      if (!payment.receiptId) {
        await this.receiptService
          .createReceipt(payment.paymentId)
          .catch((err) =>
            this.logger.error('Ошибка создания чека', {
              paymentId: payment.id,
              error: err.message,
            }),
          );
      }
      return;
    }

    // Получаем текущие dailyUpdates из metadata первого платежа
    const primaryPayment = rental.Payment[0];
    const baseMetadata = (primaryPayment.metadata as any) || {};
    const dailyUpdates: Array<{
      date: string;
      newStart?: number;
      newEnd?: number;
    }> = baseMetadata.dailyUpdates || [];

    // Добавляем обновление для этого дня
    const targetDateStr = new Date(date).toISOString().split('T')[0];
    const existingUpdateIndex = dailyUpdates.findIndex(
      (u) => u.date.split('T')[0] === targetDateStr,
    );

    if (existingUpdateIndex >= 0) {
      dailyUpdates[existingUpdateIndex].newStart = dailyStartHour;
    } else {
      // Сохраняем дату в формате YYYY-MM-DD (без времени)
      dailyUpdates.push({ date: targetDateStr, newStart: dailyStartHour });
    }

    // Обновляем metadata первого платежа
    await this.paymentRepository.updateMetadata(primaryPayment.id, {
      ...baseMetadata,
      dailyUpdates,
    });

    // Обновляем Google Calendar для конкретного дня
    const calendarEvent =
      await this.googleCalendarEventRepo.findByRentalRecordId(rentalId);
    if (calendarEvent && calendarEvent.allEventIds) {
      const eventIds = calendarEvent.allEventIds as string[];
      const targetDayIndex = eventIds.findIndex((_, idx) => {
        const dayDate = new Date(rental.time_start);
        dayDate.setDate(dayDate.getDate() + idx);
        return dayDate.toISOString().split('T')[0] === targetDateStr;
      });

      if (targetDayIndex >= 0 && targetDayIndex < eventIds.length) {
        const dayEnd = new Date(rental.time_end);
        dayEnd.setDate(dayEnd.getDate() - (eventIds.length - 1 - targetDayIndex));
        dayEnd.setUTCHours(dailyEndHour - 3, 0, 0, 0);

        await this.googleCalendarIntegration.updateEventForRental(
          rentalId,
          rental.userId,
          eventIds[targetDayIndex],
          newStartTime,
          dayEnd,
        );
      }
    }

    if (!payment.receiptId) {
      await this.receiptService.createReceipt(payment.paymentId).catch((err) =>
        this.logger.error('Ошибка создания чека', {
          paymentId: payment.id,
          error: err.message,
        }),
      );
    }

    await this.notificationOrchestrator.sendImmediateIfNeeded(rental);
  }

  private calculatePaymentAmount(
    price: number,
    timeStart: Date,
    timeEnd: Date,
  ): number {
    const durationHours = (timeEnd.getTime() - timeStart.getTime()) / 3_600_000;
    return parseFloat((durationHours * price).toFixed(2));
  }

  private validateCancellationTime(rentalDate: Date): void {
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

  private extractHour(dateTime: Date): number {
    return new Date(dateTime).getUTCHours() + 3;
  }
}
