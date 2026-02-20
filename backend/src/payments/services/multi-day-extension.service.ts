import { Injectable, BadRequestException, NotFoundException, Inject } from '@nestjs/common';
import { RentalRepository } from '../repositories/rental.repository';
import { PaymentRepository } from '../repositories/payment.repository';
import { AvailabilityService } from './availability.service';
import { QrCodeService } from '../../qr-codes/qr-code.service';
import { PinoLogger } from 'nestjs-pino';

interface DayUpdate {
  date: string; // YYYY-MM-DD
  newStart?: number; // час по Москве (0-24)
  newEnd?: number; // час по Москве (0-24)
}

@Injectable()
export class MultiDayExtensionService {
  constructor(
    private readonly rentalRepository: RentalRepository,
    private readonly paymentRepository: PaymentRepository,
    private readonly availabilityService: AvailabilityService,
    private readonly qrCodeService: QrCodeService,
    @Inject('PAYMENT_GATEWAY') private readonly paymentGateway: any,
    private readonly logger: PinoLogger,
  ) {
    this.logger.setContext(MultiDayExtensionService.name);
  }

  /**
   * Извлекает час по Москве из DateTime (который хранится в БД как UTC+3)
   */
  private extractMoscowHour(date: Date): number {
    return date.getUTCHours() + 3 + date.getUTCMinutes() / 60;
  }

  /**
   * Создаёт дату UTC из даты и часа по Москве
   */
  private createUtcDateFromMoscowHour(date: Date, moscowHour: number): Date {
    const [hours, minutes] = this.splitHour(moscowHour);
    const result = new Date(date);
    result.setUTCHours(hours - 3, minutes, 0, 0);
    return result;
  }

  /**
   * Разделяет час на часы и минуты (например, 14.5 → [14, 30])
   */
  private splitHour(hour: number): [number, number] {
    const h = Math.floor(hour);
    const m = Math.round((hour - h) * 60);
    return [h, m];
  }

  /**
   * Получает dailyUpdates из metadata
   */
  private getDailyUpdates(metadata: any): DayUpdate[] {
    if (!metadata?.dailyUpdates) return [];
    return Array.isArray(metadata.dailyUpdates) ? metadata.dailyUpdates : [];
  }

  /**
   * Находит обновление для конкретного дня
   */
  private findDayUpdate(dailyUpdates: DayUpdate[], dateStr: string): DayUpdate | undefined {
    return dailyUpdates.find(u => u.date === dateStr);
  }

  /**
   * Продление дня мульти-аренды (увеличение времени окончания)
   */
  async extendDay(
    userId: string,
    paymentId: string,
    targetDate: Date,
    newEndHourMoscow: number, // час по Москве (например, 18 для 18:00)
  ): Promise<{ confirmationUrl?: string; paymentId: string }> {
    const frontendUrl = process.env.FRONTEND_URL;
    if (!frontendUrl) {
      throw new BadRequestException('FRONTEND_URL is not configured');
    }

    const rental = await this.rentalRepository.findRentalByPaymentId(paymentId, userId);
    if (!rental) throw new NotFoundException('Аренда не найдена');
    if (!rental.isMultiDay) {
      throw new BadRequestException('Метод предназначен только для мульти-дневной аренды');
    }
    if (['canceled', 'refunded'].includes(rental.status)) {
      throw new BadRequestException('Нельзя продлить отменённую аренду');
    }

    // Извлекаем metadata из ВСЕХ платежей аренды
    let dailyStartHour = 0;
    let dailyEndHour = 24;
    const allDailyUpdates: DayUpdate[] = [];

    for (const payment of rental.Payment || []) {
      let metadata: any = payment.metadata;
      if (typeof metadata === 'string') {
        try {
          metadata = JSON.parse(metadata);
        } catch (e) {
          // Игнорируем ошибку
        }
      }

      // Извлекаем dailyStartHour/dailyEndHour из первого платежа с ними
      if (metadata?.dailyStartHour !== undefined && dailyStartHour === 0) {
        dailyStartHour = metadata.dailyStartHour;
      }
      if (metadata?.dailyEndHour !== undefined && dailyEndHour === 24) {
        dailyEndHour = metadata.dailyEndHour;
      }

      // Собираем dailyUpdates из всех платежей
      if (Array.isArray(metadata?.dailyUpdates)) {
        allDailyUpdates.push(...metadata.dailyUpdates);
      }
    }

    // Получаем дату в формате YYYY-MM-DD
    const dateStr = targetDate.toISOString().split('T')[0];
    const targetDateOnly = new Date(targetDate);
    targetDateOnly.setHours(0, 0, 0, 0);

    // Проверяем что дата в диапазоне аренды
    const rentalStartDate = new Date(rental.time_start);
    rentalStartDate.setHours(0, 0, 0, 0);
    const rentalEndDate = new Date(rental.time_end);
    rentalEndDate.setHours(0, 0, 0, 0);

    if (targetDateOnly < rentalStartDate || targetDateOnly > rentalEndDate) {
      throw new BadRequestException('Дата вне диапазона аренды');
    }

    // Определяем текущее время окончания дня (с учётом предыдущих продлений)
    const dayUpdate = this.findDayUpdate(allDailyUpdates, dateStr);
    const currentEndHour = dayUpdate?.newEnd ?? dailyEndHour;

    this.logger.info('Продление дня', {
      rentalId: rental.id,
      date: dateStr,
      currentEndHour,
      newEndHour: newEndHourMoscow,
      dailyStartHour,
      dailyEndHour,
      allDailyUpdatesCount: allDailyUpdates.length,
    });

    // Проверяем что новое время больше текущего
    if (newEndHourMoscow <= currentEndHour) {
      throw new BadRequestException(
        `Новое время (${newEndHourMoscow}:00) должно быть позже текущего (${currentEndHour}:00)`,
      );
    }

    // Проверяем что не выходим за рамки закрытия коворкинга
    const closingHour = this.extractMoscowHour(rental.Coworking.closingTime);
    if (newEndHourMoscow > closingHour) {
      throw new BadRequestException(
        `Нельзя продлить позже закрытия коворкинга (${closingHour}:00)`,
      );
    }

    // Проверяем доступность времени
    const isAvailable = await this.availabilityService.checkAvailabilityForDayExtension(
      rental.coworkingId,
      targetDateOnly,
      currentEndHour,
      newEndHourMoscow,
      rental.id,
    );

    if (!isAvailable) {
      throw new BadRequestException('Выбранное время недоступно');
    }

    // Считаем доплату
    const additionalHours = newEndHourMoscow - currentEndHour;
    const additionalAmount = parseFloat((additionalHours * rental.Coworking.price).toFixed(2));

    if (additionalAmount <= 0) {
      throw new BadRequestException('Сумма доплаты должна быть больше 0');
    }

    this.logger.info('Доплата рассчитана', {
      additionalHours,
      additionalAmount,
      pricePerHour: rental.Coworking.price,
    });

    // Создаём платёж
    const newEndTimeUtc = this.createUtcDateFromMoscowHour(targetDateOnly, newEndHourMoscow);

    const paymentResponse = await this.paymentGateway.createPayment({
      amount: additionalAmount,
      description: `Продление аренды "${rental.Coworking.name}" на ${targetDateOnly.toLocaleDateString('ru-RU')} до ${newEndHourMoscow}:00`,
      customerEmail: rental.User.email,
      metadata: {
        type: 'extension_day',
        rentalId: rental.id,
        date: dateStr, // Сохраняем как YYYY-MM-DD
        newEndHour: newEndHourMoscow,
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

    await this.paymentRepository.createPaymentRecord(
      rental.id,
      paymentResponse.id,
      paymentResponse.status,
      additionalAmount,
      qrCodeData,
      accessCode,
      {
        type: 'extension_day',
        rentalId: rental.id,
        date: dateStr,
        newEndHour: newEndHourMoscow,
        dailyStartHour,
        dailyEndHour,
      },
    );

    return {
      confirmationUrl: paymentResponse.confirmationUrl,
      paymentId: paymentResponse.id,
    };
  }

  /**
   * Расширение дня назад (уменьшение времени начала)
   */
  async expandBackward(
    userId: string,
    paymentId: string,
    targetDate: Date,
    newStartHourMoscow: number, // час по Москве
  ): Promise<{ confirmationUrl?: string; paymentId: string }> {
    const frontendUrl = process.env.FRONTEND_URL;
    if (!frontendUrl) {
      throw new BadRequestException('FRONTEND_URL is not configured');
    }

    const rental = await this.rentalRepository.findRentalByPaymentId(paymentId, userId);
    if (!rental) throw new NotFoundException('Аренда не найдена');
    if (!rental.isMultiDay) {
      throw new BadRequestException('Метод предназначен только для мульти-дневной аренды');
    }
    if (['canceled', 'refunded'].includes(rental.status)) {
      throw new BadRequestException('Нельзя расширить отменённую аренду');
    }

    // Извлекаем metadata из ВСЕХ платежей аренды
    let dailyStartHour = 0;
    let dailyEndHour = 24;
    const allDailyUpdates: DayUpdate[] = [];

    for (const payment of rental.Payment || []) {
      let metadata: any = payment.metadata;
      if (typeof metadata === 'string') {
        try {
          metadata = JSON.parse(metadata);
        } catch (e) {
          // Игнорируем ошибку
        }
      }

      // Извлекаем dailyStartHour/dailyEndHour из первого платежа с ними
      if (metadata?.dailyStartHour !== undefined && dailyStartHour === 0) {
        dailyStartHour = metadata.dailyStartHour;
      }
      if (metadata?.dailyEndHour !== undefined && dailyEndHour === 24) {
        dailyEndHour = metadata.dailyEndHour;
      }

      // Собираем dailyUpdates из всех платежей
      if (Array.isArray(metadata?.dailyUpdates)) {
        allDailyUpdates.push(...metadata.dailyUpdates);
      }
    }

    // Получаем дату в формате YYYY-MM-DD
    const dateStr = targetDate.toISOString().split('T')[0];
    const targetDateOnly = new Date(targetDate);
    targetDateOnly.setHours(0, 0, 0, 0);

    // Проверяем что дата в диапазоне аренды
    const rentalStartDate = new Date(rental.time_start);
    rentalStartDate.setHours(0, 0, 0, 0);
    const rentalEndDate = new Date(rental.time_end);
    rentalEndDate.setHours(0, 0, 0, 0);

    if (targetDateOnly < rentalStartDate || targetDateOnly > rentalEndDate) {
      throw new BadRequestException('Дата вне диапазона аренды');
    }

    // Проверяем что дата не в прошлом
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (targetDateOnly < today) {
      throw new BadRequestException('Нельзя расширить прошедший день');
    }

    // Определяем текущее время начала дня (с учётом предыдущих расширений)
    const dayUpdate = this.findDayUpdate(allDailyUpdates, dateStr);
    const currentStartHour = dayUpdate?.newStart ?? dailyStartHour;

    this.logger.info('Расширение дня назад', {
      rentalId: rental.id,
      date: dateStr,
      currentStartHour,
      newStartHour: newStartHourMoscow,
      dailyStartHour,
      dailyEndHour,
      allDailyUpdatesCount: allDailyUpdates.length,
    });

    // Проверяем что новое время раньше текущего
    if (newStartHourMoscow >= currentStartHour) {
      throw new BadRequestException(
        `Новое время (${newStartHourMoscow}:00) должно быть раньше текущего (${currentStartHour}:00)`,
      );
    }

    // Проверяем что не выходим за рамки открытия коворкинга
    const openingHour = this.extractMoscowHour(rental.Coworking.openingTime);
    if (newStartHourMoscow < openingHour) {
      throw new BadRequestException(
        `Нельзя начать раньше открытия коворкинга (${openingHour}:00)`,
      );
    }

    // Проверяем доступность времени
    const isAvailable = await this.availabilityService.checkAvailabilityForDayExtension(
      rental.coworkingId,
      targetDateOnly,
      newStartHourMoscow,
      currentStartHour,
      rental.id,
    );

    if (!isAvailable) {
      throw new BadRequestException('Выбранное время недоступно');
    }

    // Считаем доплату
    const additionalHours = currentStartHour - newStartHourMoscow;
    const additionalAmount = parseFloat((additionalHours * rental.Coworking.price).toFixed(2));

    if (additionalAmount <= 0) {
      throw new BadRequestException('Сумма доплаты должна быть больше 0');
    }

    this.logger.info('Доплата рассчитана', {
      additionalHours,
      additionalAmount,
      pricePerHour: rental.Coworking.price,
    });

    // Создаём платёж
    const newStartTimeUtc = this.createUtcDateFromMoscowHour(targetDateOnly, newStartHourMoscow);

    const paymentResponse = await this.paymentGateway.createPayment({
      amount: additionalAmount,
      description: `Расширение аренды "${rental.Coworking.name}" на ${targetDateOnly.toLocaleDateString('ru-RU')} с ${newStartHourMoscow}:00`,
      customerEmail: rental.User.email,
      metadata: {
        type: 'expand_backward_day',
        rentalId: rental.id,
        date: dateStr,
        newStartHour: newStartHourMoscow,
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

    await this.paymentRepository.createPaymentRecord(
      rental.id,
      paymentResponse.id,
      paymentResponse.status,
      additionalAmount,
      qrCodeData,
      accessCode,
      {
        type: 'expand_backward_day',
        rentalId: rental.id,
        date: dateStr,
        newStartHour: newStartHourMoscow,
        dailyStartHour,
        dailyEndHour,
      },
    );

    return {
      confirmationUrl: paymentResponse.confirmationUrl,
      paymentId: paymentResponse.id,
    };
  }

  /**
   * Обработка успешного платежа продления (публичный метод для webhook)
   */
  async handleMultiDayExtensionPayment(
    paymentId: string,
    rentalId: number,
    dateStr: string,
    newEndHour: number,
  ): Promise<void> {
    const rental = await this.rentalRepository.findById(rentalId);
    if (!rental) {
      this.logger.error('Аренда не найдена при обработке продления', { rentalId });
      return;
    }

    // Конвертируем UTC дату в локальную YYYY-MM-DD
    const localDateStr = new Date(dateStr).toISOString().split('T')[0];

    // Обновляем dailyUpdates в metadata первого платежа
    const primaryPayment = rental.Payment[0];
    const baseMetadata = (primaryPayment.metadata as any) || {};
    const dailyUpdates = this.getDailyUpdates(baseMetadata);

    // Находим существующее обновление или добавляем новое
    const existingIndex = dailyUpdates.findIndex(u => u.date === localDateStr);
    if (existingIndex >= 0) {
      dailyUpdates[existingIndex].newEnd = newEndHour;
    } else {
      dailyUpdates.push({ date: localDateStr, newEnd: newEndHour });
    }

    await this.paymentRepository.updateMetadata(primaryPayment.id, {
      ...baseMetadata,
      dailyUpdates,
    });

    this.logger.info('Продление дня сохранено', {
      rentalId,
      dateStr,
      localDateStr,
      newEndHour,
      dailyUpdates,
    });

    // TODO: Обновить Google Calendar для конкретного дня
    // Нужно обновить только событие для этого дня из allEventIds
  }

  /**
   * Обработка успешного платежа расширения назад (публичный метод для webhook)
   */
  async handleMultiDayExpandBackwardPayment(
    paymentId: string,
    rentalId: number,
    dateStr: string,
    newStartHour: number,
  ): Promise<void> {
    const rental = await this.rentalRepository.findById(rentalId);
    if (!rental) {
      this.logger.error('Аренда не найдена при обработке расширения', { rentalId });
      return;
    }

    // Обновляем dailyUpdates в metadata первого платежа
    const primaryPayment = rental.Payment[0];
    const baseMetadata = (primaryPayment.metadata as any) || {};
    const dailyUpdates = this.getDailyUpdates(baseMetadata);

    // Конвертируем UTC дату в локальную YYYY-MM-DD
    const localDateStr = new Date(dateStr).toISOString().split('T')[0];

    // Находим существующее обновление или добавляем новое
    const existingIndex = dailyUpdates.findIndex(u => u.date === localDateStr);
    if (existingIndex >= 0) {
      dailyUpdates[existingIndex].newStart = newStartHour;
    } else {
      dailyUpdates.push({ date: localDateStr, newStart: newStartHour });
    }

    await this.paymentRepository.updateMetadata(primaryPayment.id, {
      ...baseMetadata,
      dailyUpdates,
    });

    this.logger.info('Расширение дня сохранено', {
      rentalId,
      dateStr,
      localDateStr,
      newStartHour,
      dailyUpdates,
    });

    // TODO: Обновить Google Calendar для конкретного дня
    // TODO: Обновить уведомления
  }
}
