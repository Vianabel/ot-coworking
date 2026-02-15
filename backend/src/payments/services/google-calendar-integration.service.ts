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
        rentalId: rental.id,
        error: error.message,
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
}
