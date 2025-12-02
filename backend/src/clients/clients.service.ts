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

@Injectable()
export class ClientsService {
  constructor(
    private readonly clientRepository: ClientRepository,
    private readonly logger: PinoLogger,
  ) {
    logger.setContext(ClientsService.name);
  }

  @LogExecution()
  async getProfile(userId: string): Promise<ProfileView> {
    this.logger.info(`Поиск профиля пользователя с ID: ${userId}`);
    const profile: ProfileView | null =
      await this.clientRepository.getProfile(userId);
    if (!profile) {
      this.logger.warn(`Профиль с ID ${userId} не найден`);
      throw new NotFoundException(`Профиль с ID ${userId} не найден`);
    }
    this.logger.debug(`Найден профиль пользователя: ${profile.email}`);
    return profile;
  }

  @LogExecution()
  async updateProfile(
    userId: string,
    dto: ClientInfoDto,
  ): Promise<UpdateProfileView> {
    this.logger.info(`Обновление профиля пользователя ID: ${userId}`, {
      dto,
    });
    if (dto.email) {
      this.logger.debug(`Проверка email ${dto.email} на уникальность`);
      const existingEmail: { id: string } | null =
        await this.clientRepository.findExistEmail(dto.email, userId);
      if (existingEmail) {
        this.logger.warn(
          `Email ${dto.email} уже используется другим пользователем`,
        );
        throw new ConflictException('Этот email уже используется');
      }
      const oldEmail: string | null =
        await this.clientRepository.getEmail(userId);
      if (oldEmail && dto.email != oldEmail) {
        this.logger.info(
          `Обновление email с ${oldEmail} на ${dto.email} для пользователя ${userId}`,
        );
        await this.clientRepository.updateEmailStatusAndLink(userId, dto.email);
      }
    }

    this.logger.info(`Профиль пользователя ID: ${userId} успешно обновлен`);
    return this.clientRepository.updateProfile(
      dto.email || undefined,
      dto.name || undefined,
      userId,
    );
  }
}
