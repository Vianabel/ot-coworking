import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ClientInfoDto } from '../dto/clients.dto';
import { ClientRepository } from './client.repository';
import { ProfileView, UpdateProfileView } from '../types/client.types';
import { PinoLogger } from 'nestjs-pino';
import { LogExecution } from '../decorators/log.decorator';
import { MetricsService } from '../metrics/metrics.service';

@Injectable()
export class ClientsService {
  constructor(
    private readonly clientRepository: ClientRepository,
    private readonly logger: PinoLogger,
    private readonly metricsService: MetricsService,
  ) {
    logger.setContext(ClientsService.name);
  }

  @LogExecution()
  async getProfile(
    userId: string,
    userRole: string = 'anonymous',
  ): Promise<ProfileView> {
    return this.metricsService.trackOperation<ProfileView>(
      'client',
      'get_profile',
      userRole,
      async () => {
        this.logger.info(`Поиск профиля пользователя с ID: ${userId}`, {
          userRole,
        });
        const profile: ProfileView | null =
          await this.clientRepository.getProfile(userId);
        if (!profile) {
          this.logger.warn(`Профиль с ID ${userId} не найден`, { userRole });
          throw new NotFoundException(`Профиль с ID ${userId} не найден`);
        }
        this.logger.debug(`Найден профиль пользователя: ${profile.email}`, {
          userRole,
        });
        return profile;
      },
    );
  }

  @LogExecution()
  async updateProfile(
    userId: string,
    dto: ClientInfoDto,
    userRole: string = 'anonymous',
  ): Promise<UpdateProfileView> {
    return this.metricsService.trackOperation<UpdateProfileView>(
      'client',
      'update_profile',
      userRole,
      async () => {
        this.logger.info(`Обновление профиля пользователя ID: ${userId}`, {
          userRole,
          dto,
        });

        if (dto.email) {
          this.logger.debug(`Проверка email ${dto.email} на уникальность`, {
            userRole,
          });
          const existingEmail: { id: string } | null =
            await this.clientRepository.findExistEmail(dto.email, userId);
          if (existingEmail) {
            this.logger.warn(
              `Email ${dto.email} уже используется другим пользователем`,
              { userRole },
            );
            throw new ConflictException('Этот email уже используется');
          }
          const oldEmail: string | null =
            await this.clientRepository.getEmail(userId);
          if (oldEmail && dto.email != oldEmail) {
            this.logger.info(
              `Обновление email с ${oldEmail} на ${dto.email} для пользователя ${userId}`,
              { userRole },
            );
            await this.clientRepository.updateEmailStatusAndLink(
              userId,
              dto.email,
            );
          }
        }

        this.logger.info(
          `Профиль пользователя ID: ${userId} успешно обновлен`,
          {
            userRole,
          },
        );

        return this.clientRepository.updateProfile(
          dto.email || undefined,
          dto.name || undefined,
          userId,
        );
      },
    );
  }
}
