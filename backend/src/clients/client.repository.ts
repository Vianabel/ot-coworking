import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { ProfileView } from '../types/client.types';
import * as uuid from 'uuid';
import { EmailService } from '../email/email.service';
import { MetricsService } from '../metrics/metrics.service';
import { PinoLogger } from 'nestjs-pino';

@Injectable()
export class ClientRepository {
  constructor(
    private readonly prisma: PrismaService,
    private emailService: EmailService,
    private readonly metricsService: MetricsService,
    private readonly logger: PinoLogger,
  ) {
    logger.setContext(ClientRepository.name);
  }

  async getProfile(userId: string): Promise<ProfileView | null> {
    return this.metricsService.trackDatabaseQuery<ProfileView | null>(
      'client',
      'get_profile',
      'user',
      async () => {
        this.logger.debug(`Получение профиля пользователя ID: ${userId}`);
        return this.prisma.user.findUnique({
          where: { id: userId },
          select: {
            name: true,
            email: true,
          },
        });
      },
    );
  }

  async findExistEmail(email: string, userId: string) {
    return this.metricsService.trackDatabaseQuery<any>(
      'client',
      'find_exist_email',
      'user',
      async () => {
        this.logger.debug(
          `Поиск существующего email: ${email}, исключая пользователя: ${userId}`,
        );
        return this.prisma.user.findFirst({
          where: {
            email: email,
            NOT: { id: userId },
          },
          select: { id: true },
        });
      },
    );
  }

  async getEmail(userId: string): Promise<string | null> {
    return this.metricsService.trackDatabaseQuery<string | null>(
      'client',
      'get_email',
      'user',
      async () => {
        this.logger.debug(`Получение email пользователя ID: ${userId}`);
        const user = await this.prisma.user.findFirst({
          where: { id: userId },
          select: { email: true },
        });
        return user ? user.email : null;
      },
    );
  }

  async updateEmailStatusAndLink(userId: string, newEmail: string) {
    return this.metricsService.trackDatabaseQuery<void>(
      'client',
      'update_email_status',
      'user',
      async () => {
        this.logger.debug(
          `Обновление email и отправка ссылки активации для пользователя: ${userId}, новый email: ${newEmail}`,
        );
        const activationLink: string = uuid.v4();
        await this.prisma.user.update({
          where: { id: userId },
          data: {
            isActivated: false,
            activationLink: activationLink,
            email: newEmail,
          },
        });

        await this.emailService
          .sendActivationLink(
            newEmail,
            `${process.env.API_URL}/auth/activate/${activationLink}`,
          )
          .catch(console.error);
      },
    );
  }

  async updateProfile(
    email: string | undefined,
    name: string | undefined,
    userId: string,
  ) {
    return this.metricsService.trackDatabaseQuery<any>(
      'client',
      'update_profile',
      'user',
      async () => {
        this.logger.debug(`Обновление профиля пользователя ID: ${userId}`);
        return this.prisma.user.update({
          where: { id: userId },
          data: {
            email: email || undefined,
            name: name || undefined,
          },
        });
      },
    );
  }
}
