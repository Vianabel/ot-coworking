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
    // Проверка лимита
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

  private extractHour(dateTime: Date): number {
    return new Date(dateTime).getUTCHours() + 3;
  }
}
