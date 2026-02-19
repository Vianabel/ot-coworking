import { Injectable } from '@nestjs/common';
import { GoogleCalendarService } from '../../google-calendar/google-calendar.service';
import { GoogleCalendarEventRepository } from '../../google-calendar/google-calendar-event.repository';
import { PinoLogger } from 'nestjs-pino';

@Injectable()
export class GoogleCalendarIntegrationService {
  constructor(
    private readonly googleCalendarService: GoogleCalendarService,
    private readonly googleCalendarEventRepo: GoogleCalendarEventRepository,
    private readonly logger: PinoLogger,
  ) {
    this.logger.setContext(GoogleCalendarIntegrationService.name);
  }

  async createEventForRental(rental: any): Promise<void> {
    try {
      const isMultiDay = rental.isMultiDay || false;
      
      this.logger.info('Создание события Google Calendar', {
        rentalId: rental.id,
        isMultiDay,
        timeStart: rental.time_start,
        timeEnd: rental.time_end,
      });
      
      if (isMultiDay) {
        // Для мульти-дневной аренды создаём события на каждый день
        const startDate = new Date(rental.time_start);
        const endDate = new Date(rental.time_end);
        
        // Извлекаем ежедневное время из rental напрямую
        const dailyStartHour = rental.time_start.getUTCHours() + 3;
        const dailyEndHour = rental.time_end.getUTCHours() + 3;
        
        this.logger.debug('Параметры мульти-дневной аренды', {
          startDate,
          endDate,
          dailyStartHour,
          dailyEndHour,
        });
        
        const eventIds: string[] = [];
        const currentDay = new Date(startDate);
        
        while (currentDay <= endDate) {
          const dayStart = new Date(currentDay);
          dayStart.setUTCHours(dailyStartHour - 3, 0, 0, 0);
          
          const dayEnd = new Date(currentDay);
          dayEnd.setUTCHours(dailyEndHour - 3, 0, 0, 0);
          
          const dayRental = {
            ...rental,
            time_start: dayStart,
            time_end: dayEnd,
          };
          
          const eventId = await this.googleCalendarService.createEvent(
            rental.userId,
            dayRental,
          );
          
          this.logger.debug('Создание события для дня', {
            date: currentDay.toISOString(),
            eventId,
          });
          
          if (eventId) {
            eventIds.push(eventId);
          }
          
          currentDay.setDate(currentDay.getDate() + 1);
        }
        
        // Сохраняем все ID событий
        if (eventIds.length > 0) {
          await this.googleCalendarEventRepo.create({
            userId: rental.userId,
            rentalRecordId: rental.id,
            googleEventId: eventIds[0],
            allEventIds: eventIds,
          });
          
          this.logger.info('События Google Calendar созданы (мульти-день)', {
            rentalId: rental.id,
            eventsCount: eventIds.length,
            eventIds,
          });
        } else {
          this.logger.warn('Не удалось создать ни одного события Google Calendar', {
            rentalId: rental.id,
          });
        }
      } else {
        // Для обычной аренды создаём одно событие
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
        } else {
          this.logger.warn('Не удалось создать событие Google Calendar', {
            rentalId: rental.id,
          });
        }
      }
    } catch (error) {
      this.logger.error('Ошибка при создании события в Google Calendar', {
        rentalId: rental.id,
        error: error.message,
        stack: error.stack,
      });
    }
  }

  async updateEventForRental(
    rentalId: number,
    userId: string,
    eventId: string,
    start: Date,
    end: Date,
  ): Promise<void> {
    try {
      await this.googleCalendarService.updateEvent(userId, eventId, start, end);
      this.logger.info('Событие Google Calendar обновлено', {
        rentalId,
        eventId,
      });
    } catch (error) {
      this.logger.error('Ошибка обновления Google Calendar', {
        rentalId,
        error: error.message,
      });
    }
  }

  async deleteEventForRental(
    rentalId: number,
    userId: string,
    googleEventId: string,
  ): Promise<void> {
    try {
      await this.googleCalendarService.deleteEvent(userId, googleEventId);
      await this.googleCalendarEventRepo.deleteByRentalRecordId(rentalId);
      this.logger.info('Событие Google Calendar удалено', {
        rentalId,
        eventId: googleEventId,
      });
    } catch (error) {
      this.logger.error('Ошибка удаления события Google Calendar', {
        rentalId,
        error: error.message,
      });
    }
  }

  async findAndDeleteEvent(rentalId: number, userId: string): Promise<void> {
    const calendarEvent =
      await this.googleCalendarEventRepo.findByRentalRecordId(rentalId);
    if (calendarEvent) {
      await this.deleteEventForRental(
        rentalId,
        userId,
        calendarEvent.googleEventId,
      );
    }
  }

  async findAndDeleteAllEvents(rentalId: number, userId: string): Promise<void> {
    const calendarEvent =
      await this.googleCalendarEventRepo.findByRentalRecordId(rentalId);
    if (calendarEvent) {
      // Для мульти-дневной аренды удаляем все события
      if (calendarEvent.allEventIds && Array.isArray(calendarEvent.allEventIds)) {
        const eventIds = calendarEvent.allEventIds as string[];
        for (const eventId of eventIds) {
          try {
            await this.googleCalendarService.deleteEvent(userId, eventId);
          } catch (error) {
            this.logger.error('Ошибка удаления события Google Calendar', {
              rentalId,
              eventId,
              error: error.message,
            });
          }
        }
      } else {
        // Для обычной аренды удаляем одно событие
        await this.googleCalendarService.deleteEvent(userId, calendarEvent.googleEventId);
      }
      
      await this.googleCalendarEventRepo.deleteByRentalRecordId(rentalId);
      this.logger.info('События Google Calendar удалены', {
        rentalId,
        isMultiDay: !!(calendarEvent.allEventIds && Array.isArray(calendarEvent.allEventIds)),
      });
    }
  }
}
