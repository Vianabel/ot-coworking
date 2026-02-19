import {
  Injectable,
  BadRequestException,
  NotFoundException,
  Inject,
} from '@nestjs/common';
import { CACHE_MANAGER, Cache } from '@nestjs/cache-manager';
import { RentalRepository } from '../repositories/rental.repository';
import { CoworkingRepository } from '../../coworkings/coworking.repository';
import { PinoLogger } from 'nestjs-pino';

@Injectable()
export class AvailabilityService {
  constructor(
    private readonly rentalRepository: RentalRepository,
    private readonly coworkingRepository: CoworkingRepository,
    private readonly logger: PinoLogger,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
  ) {
    this.logger.setContext(AvailabilityService.name);
  }

  private validateDateLimit(date: Date, context: string) {
    const maxDate = new Date();
    maxDate.setDate(maxDate.getDate() + 30);
    maxDate.setHours(0, 0, 0, 0);
    if (date > maxDate) {
      throw new BadRequestException(
        `Нельзя арендовать более чем на 30 дней вперёд. Запрошенная дата: ${date.toISOString()}`,
      );
    }
  }

  async checkAvailability(
    coworkingId: number,
    start: Date,
    end: Date,
    excludeRentalId?: number,
  ): Promise<{
    availableSlots: Array<{ startHour: number; endHour: number }>;
    workHours: { open: number; close: number };
  }> {
    this.validateDateLimit(start, 'checkAvailability start');
    this.validateDateLimit(end, 'checkAvailability end');

    this.logger.debug('Проверка доступности', {
      coworkingId,
      start,
      end,
      excludeRentalId,
    });

    if (start >= end) {
      throw new BadRequestException(
        'Дата начала должна быть раньше даты окончания',
      );
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (start < today) {
      throw new BadRequestException('Нельзя арендовать на прошедшую дату');
    }

    const coworking =
      await this.coworkingRepository.getCoworkingByIdTime(coworkingId);
    if (!coworking) {
      throw new NotFoundException('Коворкинг не найден');
    }

    const workStart = this.extractHour(coworking.openingTime);
    const workEnd = this.extractHour(coworking.closingTime);

    const rentals = await this.rentalRepository.findActiveRentals(
      coworkingId,
      start,
      end,
      excludeRentalId,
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

    return {
      availableSlots,
      workHours: { open: workStart, close: workEnd },
    };
  }

  async checkAvailabilityForExtension(
    coworkingId: number,
    start: Date,
    end: Date,
    excludeRentalId: number,
  ): Promise<boolean> {
    this.logger.info('checkAvailabilityForExtension вызван', {
      coworkingId,
      start,
      end,
      excludeRentalId,
    });
    const overlapping = await this.rentalRepository.findActiveRentals(
      coworkingId,
      start,
      end,
      excludeRentalId,
    );
    this.logger.info('Найдены пересекающиеся аренды', {
      count: overlapping.length,
      overlapping: overlapping.map((r) => ({
        id: r.id,
        start: r.time_start,
        end: r.time_end,
      })),
    });
    return overlapping.length === 0;
  }

  async getAvailableDates(
    coworkingId: number,
    start: Date,
    end: Date,
  ): Promise<
    Array<{
      date: string;
      hasSlots: boolean;
      availableSlots: Array<{ startHour: number; endHour: number }>;
      isToday: boolean;
    }>
  > {
    const MAX_DAYS_AHEAD = 30;
    const MIN_DAYS_BACK = 7;

    const maxDate = new Date();
    maxDate.setDate(maxDate.getDate() + MAX_DAYS_AHEAD);
    maxDate.setHours(0, 0, 0, 0);

    const minDate = new Date();
    minDate.setDate(minDate.getDate() - MIN_DAYS_BACK);
    minDate.setHours(0, 0, 0, 0);

    if (start > maxDate) {
      this.logger.warn(
        'Запрос дат за пределами 30 дней, возвращаем пустой массив',
        { start, maxDate },
      );
      return [];
    }

    if (start < minDate) {
      this.logger.warn(
        'Запрос дат слишком далеко в прошлое, возвращаем пустой массив',
        { start, minDate },
      );
      return [];
    }

    const effectiveEnd = end > maxDate ? maxDate : end;

    const cacheKey = `available_dates_${coworkingId}_${start.toISOString().split('T')[0]}_${effectiveEnd.toISOString().split('T')[0]}`;
    const cached = await this.cacheManager.get(cacheKey);
    if (cached) {
      return cached as any;
    }

    this.logger.info('Получение доступных дат', {
      coworkingId,
      start,
      end: effectiveEnd,
    });

    const coworking =
      await this.coworkingRepository.getCoworkingByIdTime(coworkingId);
    if (!coworking) {
      throw new NotFoundException('Коворкинг не найден');
    }

    const rentals = await this.rentalRepository.findActiveRentals(
      coworkingId,
      start,
      effectiveEnd,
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
    const lastDate = new Date(effectiveEnd);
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

    await this.cacheManager.set(cacheKey, allDays, 60 * 1000);
    return allDays;
  }

  async checkAvailabilityForDateRange(
    coworkingId: number,
    dates: Date[],
    timeStart: number,
    timeEnd: number,
  ): Promise<{
    available: boolean;
    conflictingDates: string[];
    workHours: { open: number; close: number };
  }> {
    const MAX_MULTI_DAY_RENTAL = 14;

    if (dates.length > MAX_MULTI_DAY_RENTAL) {
      throw new BadRequestException(
        `Максимальная длительность аренды — ${MAX_MULTI_DAY_RENTAL} дней`,
      );
    }

    if (dates.length === 0) {
      throw new BadRequestException('Массив дат не может быть пустым');
    }

    if (timeStart >= timeEnd) {
      throw new BadRequestException(
        'Время начала должно быть раньше времени окончания',
      );
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const conflictingDates: string[] = [];
    const maxDate = new Date();
    maxDate.setDate(maxDate.getDate() + 30);
    maxDate.setHours(0, 0, 0, 0);

    for (const date of dates) {
      if (date < today) {
        conflictingDates.push(date.toISOString().split('T')[0]);
      }
      if (date > maxDate) {
        conflictingDates.push(date.toISOString().split('T')[0]);
      }
    }

    if (conflictingDates.length > 0) {
      return {
        available: false,
        conflictingDates,
        workHours: { open: 0, close: 24 },
      };
    }

    const coworking =
      await this.coworkingRepository.getCoworkingByIdTime(coworkingId);
    if (!coworking) {
      throw new NotFoundException('Коворкинг не найден');
    }

    const workStart = this.extractHour(coworking.openingTime);
    const workEnd = this.extractHour(coworking.closingTime);

    if (timeStart < workStart || timeEnd > workEnd) {
      return {
        available: false,
        conflictingDates: dates.map((d) => d.toISOString().split('T')[0]),
        workHours: { open: workStart, close: workEnd },
      };
    }

    const minDate = dates[0];
    const maxDateInRange = dates[dates.length - 1];

    const startDateTime = new Date(minDate);
    startDateTime.setHours(timeStart, 0, 0, 0);

    const endDateTime = new Date(maxDateInRange);
    endDateTime.setHours(timeEnd, 0, 0, 0);

    const rentals = await this.rentalRepository.findActiveRentals(
      coworkingId,
      startDateTime,
      endDateTime,
    );

    const rentalsByDay = this.groupRentalsByDay(rentals);

    for (const date of dates) {
      const dateStr = date.toISOString().split('T')[0];
      const busySlots = rentalsByDay[dateStr] || [];

      const requestedSlot = { start: timeStart, end: timeEnd };
      const hasConflict = busySlots.some((slot) => {
        return !(requestedSlot.end <= slot.start || requestedSlot.start >= slot.end);
      });

      if (hasConflict) {
        conflictingDates.push(dateStr);
      }
    }

    return {
      available: conflictingDates.length === 0,
      conflictingDates,
      workHours: { open: workStart, close: workEnd },
    };
  }

  private calculateAvailableSlots(
    workStart: number,
    workEnd: number,
    busySlots: Array<{ start: number; end: number }>,
  ): Array<{ startHour: number; endHour: number }> {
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

  private groupRentalsByDay(
    rentals: any[],
  ): Record<string, Array<{ start: number; end: number }>> {
    const grouped: Record<string, Array<{ start: number; end: number }>> = {};

    rentals.forEach((rental) => {
      const startDate = new Date(rental.time_start);
      const endDate = new Date(rental.time_end);

      const startHour = this.extractHour(startDate);
      const endHour = this.extractHour(endDate);

      this.logger.debug('Обработка аренды для groupRentalsByDay', {
        rentalId: rental.id,
        isMultiDay: rental.isMultiDay,
        timeStart: rental.time_start,
        timeEnd: rental.time_end,
        startHour,
        endHour,
      });

      const startDay = new Date(startDate);
      startDay.setHours(0, 0, 0, 0);
      const endDay = new Date(endDate);
      endDay.setHours(0, 0, 0, 0);

      // Проверяем, мульти-дневная ли это аренда
      const isMultiDay = rental.isMultiDay || false;
      
      // Для мульти-дневной аренды вычисляем ежедневное время
      let dailyStartHour = startHour;
      let dailyEndHour = endHour;
      
      if (isMultiDay) {
        // Для мульти-дневной аренды используем время из metadata
        let metadata = rental.Payment?.[0]?.metadata;
        
        this.logger.debug('Мульти-дневная аренда, проверяем metadata', {
          rentalId: rental.id,
          metadataType: typeof metadata,
          metadataRaw: typeof metadata === 'string' ? metadata : JSON.stringify(metadata),
        });
        
        // Если metadata строка, парсим её
        if (typeof metadata === 'string') {
          try {
            metadata = JSON.parse(metadata);
            this.logger.debug('Metadata распарсена из строки', {
              rentalId: rental.id,
              metadata,
            });
          } catch (e) {
            this.logger.warn('Не удалось распарсить metadata', { 
              rentalId: rental.id,
              metadata,
              error: e.message 
            });
          }
        }
        
        if (metadata?.type === 'multi_day') {
          // Используем явные hourly значения из metadata
          if (metadata.dailyStartHour !== undefined && metadata.dailyEndHour !== undefined) {
            dailyStartHour = Number(metadata.dailyStartHour);
            dailyEndHour = Number(metadata.dailyEndHour);
            this.logger.info('Используем dailyStartHour/dailyEndHour из metadata', {
              rentalId: rental.id,
              dailyStartHour,
              dailyEndHour,
            });
          } else {
            // Фоллбэк на старую логику (если metadata старая)
            const metaStart = new Date(metadata.timeStart);
            const metaEnd = new Date(metadata.timeEnd);
            dailyStartHour = this.extractHour(metaStart);
            dailyEndHour = this.extractHour(metaEnd);
            this.logger.info('Используем timeStart/timeEnd из metadata (фоллбэк)', {
              rentalId: rental.id,
              dailyStartHour,
              dailyEndHour,
            });
          }
        } else {
          this.logger.warn('metadata.type !== multi_day', {
            rentalId: rental.id,
            metadataType: metadata?.type,
          });
        }
      }

      const currentDay = new Date(startDay);

      while (currentDay <= endDay) {
        const dateStr = currentDay.toISOString().split('T')[0];

        if (!grouped[dateStr]) {
          grouped[dateStr] = [];
        }

        let dayStartHour = 0;
        let dayEndHour = 24;

        if (isMultiDay) {
          // Для мульти-дневной аренды используем ежедневное время
          dayStartHour = dailyStartHour;
          dayEndHour = dailyEndHour;
          this.logger.debug('Мульти-дневная аренда: день занят', {
            date: dateStr,
            dayStartHour,
            dayEndHour,
          });
        } else {
          // Для обычной аренды оставляем старую логику
          if (currentDay.getTime() === startDay.getTime()) {
            dayStartHour = startHour;
          }
          if (currentDay.getTime() === endDay.getTime()) {
            dayEndHour = endHour;
          }
        }

        grouped[dateStr].push({
          start: dayStartHour,
          end: dayEndHour,
        });

        currentDay.setDate(currentDay.getDate() + 1);
      }
    });

    this.logger.debug('Результат groupRentalsByDay', {
      grouped,
    });

    return grouped;
  }

  private extractHour(dateTime: Date): number {
    return new Date(dateTime).getUTCHours() + 3;
  }
}
