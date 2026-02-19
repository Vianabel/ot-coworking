import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { google } from 'googleapis';
import { OAuth2Client } from 'google-auth-library';
import { GoogleCalendarRepository } from './google-calendar.repository';
import { RentalRecord } from '@prisma/client';
import { PinoLogger } from 'nestjs-pino';

@Injectable()
export class GoogleCalendarService {
  private oauthClient: OAuth2Client;

  constructor(
    private readonly googleCalendarRepository: GoogleCalendarRepository,
    private readonly logger: PinoLogger,
  ) {
    this.logger.setContext(GoogleCalendarService.name);
    this.oauthClient = new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET,
      process.env.GOOGLE_CALENDAR_REDIRECT_URI,
    );
  }

  generateAuthUrl(userId: string): string {
    return this.oauthClient.generateAuthUrl({
      access_type: 'offline',
      scope: ['https://www.googleapis.com/auth/calendar.events'],
      prompt: 'consent',
      state: userId,
    });
  }

  async handleCallback(code: string, userId: string): Promise<void> {
    try {
      const { tokens } = await this.oauthClient.getToken(code);

      if (!tokens.access_token) {
        throw new InternalServerErrorException('Google не вернул access_token');
      }
      if (!tokens.expiry_date) {
        throw new InternalServerErrorException('Google не вернул expiry_date');
      }

      const expiryDate = new Date(tokens.expiry_date);
      const refreshToken = tokens.refresh_token;

      await this.googleCalendarRepository.upsert(userId, {
        accessToken: tokens.access_token,
        refreshToken: refreshToken ?? null,
        expiryDate,
        calendarId: 'primary',
      });
    } catch (error) {
      console.error('Ошибка получения токенов Google:', error);
      throw new InternalServerErrorException('Ошибка получения токенов Google');
    }
  }

  private async getAuthenticatedClient(userId: string): Promise<OAuth2Client> {
    const tokenData = await this.googleCalendarRepository.findByUserId(userId);
    if (!tokenData) {
      throw new UnauthorizedException('Google Calendar не подключён');
    }

    const client = this.oauthClient;
    client.setCredentials({
      access_token: tokenData.accessToken,
      refresh_token: tokenData.refreshToken ?? undefined,
      expiry_date: tokenData.expiryDate.getTime(),
    });

    if (tokenData.expiryDate <= new Date()) {
      this.logger.warn('Токен Google Calendar истёк, пытаемся обновить', {
        userId,
        expiryDate: tokenData.expiryDate,
        now: new Date(),
      });
      
      try {
        const { credentials } = await client.refreshAccessToken();

        if (!credentials.access_token) {
          this.logger.error('Google не вернул access_token', {
            userId,
            credentials: JSON.stringify(credentials),
          });
          throw new InternalServerErrorException(
            'Не удалось обновить access_token',
          );
        }
        if (!credentials.expiry_date) {
          this.logger.error('Google не вернул expiry_date', {
            userId,
          });
          throw new InternalServerErrorException(
            'Не удалось получить expiry_date при обновлении',
          );
        }

        await this.googleCalendarRepository.upsert(userId, {
          accessToken: credentials.access_token,
          refreshToken: credentials.refresh_token ?? tokenData.refreshToken,
          expiryDate: new Date(credentials.expiry_date),
          calendarId: tokenData.calendarId,
        });

        this.logger.info('Токен Google Calendar успешно обновлён', {
          userId,
          newExpiryDate: new Date(credentials.expiry_date),
        });

        client.setCredentials(credentials);
      } catch (error: any) {
        this.logger.error('Не удалось обновить токен Google Calendar', {
          userId,
          error: error.message,
          response: error.response?.data,
        });
        throw new UnauthorizedException('Не удалось обновить токен Google');
      }
    }

    return client;
  }

  async getStatus(userId: string) {
    const token = await this.googleCalendarRepository.findByUserId(userId);
    return {
      connected: !!token,
      autoAdd: token?.autoAdd ?? false,
    };
  }

  async setAutoAdd(userId: string, autoAdd: boolean): Promise<void> {
    await this.googleCalendarRepository.updateAutoAdd(userId, autoAdd);
  }

  async disconnect(userId: string): Promise<void> {
    await this.googleCalendarRepository.delete(userId);
  }

  async createEvent(
    userId: string,
    rental: RentalRecord & {
      Coworking: { name: string; description?: string };
    },
  ): Promise<string | null> {
    const token = await this.googleCalendarRepository.findByUserId(userId);
    
    if (!token) {
      this.logger.warn('Google Calendar token не найден', { userId });
      return null;
    }
    
    if (!token.autoAdd) {
      this.logger.debug('autoAdd отключён', { userId });
      return null;
    }

    try {
      const auth = await this.getAuthenticatedClient(userId);
      const calendar = google.calendar({ version: 'v3', auth });

      const response = await calendar.events.insert({
        calendarId: token.calendarId ?? 'primary',
        requestBody: {
          summary: `Коворкинг: ${rental.Coworking.name}`,
          description: rental.Coworking.description || '',
          start: {
            dateTime: rental.time_start.toISOString(),
            timeZone: 'Europe/Moscow',
          },
          end: {
            dateTime: rental.time_end.toISOString(),
            timeZone: 'Europe/Moscow',
          },
        },
      });

      this.logger.info('Событие Google Calendar создано', {
        userId,
        eventId: response.data.id,
        rentalId: rental.id,
      });

      return response.data.id ?? null;
    } catch (error: any) {
      this.logger.error('Ошибка создания события в Google Calendar', {
        userId,
        rentalId: rental.id,
        error: error.message,
        response: error.response?.data,
      });
      return null;
    }
  }

  async updateEvent(
    userId: string,
    eventId: string,
    startTime: Date,
    endTime: Date,
  ): Promise<void> {
    const token = await this.googleCalendarRepository.findByUserId(userId);
    if (!token) {
      throw new NotFoundException('Google Calendar token not found');
    }

    const auth = new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET,
      process.env.GOOGLE_REDIRECT_URI,
    );
    auth.setCredentials({
      access_token: token.accessToken,
      refresh_token: token.refreshToken,
      expiry_date: token.expiryDate.getTime(),
    });

    const calendar = google.calendar({ version: 'v3', auth });

    await calendar.events.update({
      calendarId: token.calendarId || 'primary',
      eventId,
      requestBody: {
        start: { dateTime: startTime.toISOString() },
        end: { dateTime: endTime.toISOString() },
      },
    });
  }

  async deleteEvent(userId: string, eventId: string): Promise<boolean> {
    try {
      const auth = await this.getAuthenticatedClient(userId);
      const calendar = google.calendar({ version: 'v3', auth });

      await calendar.events.delete({
        calendarId: 'primary',
        eventId,
      });

      return true;
    } catch (error) {
      console.error('Ошибка удаления события из Google Calendar:', error);
      return false;
    }
  }
}
