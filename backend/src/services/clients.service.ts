import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ClientInfoDto } from '../dto/clients.dto';
import { ClientRepository } from '../repositories/client.repository';
import { ProfileView, UpdateProfileView } from '../types/client.types';

@Injectable()
export class ClientsService {
  constructor(private readonly clientRepository: ClientRepository) {}

  async getProfile(userId: string): Promise<ProfileView> {
    const profile: ProfileView | null =
      await this.clientRepository.getProfile(userId);
    if (!profile) {
      throw new NotFoundException(`Профиль с ID ${userId} не найден`);
    }
    return profile;
  }

  async updateProfile(
    userId: string,
    dto: ClientInfoDto,
  ): Promise<UpdateProfileView> {
    if (dto.email) {
      const existingEmail: { id: string } | null =
        await this.clientRepository.findExistEmail(dto.email, userId);
      if (existingEmail) {
        throw new ConflictException('Этот email уже используется');
      }
      const oldEmail: string | null =
        await this.clientRepository.getEmail(userId);
      if (oldEmail && dto.email != oldEmail) {
        await this.clientRepository.updateEmailStatusAndLink(userId, dto.email);
      }
    }

    return this.clientRepository.updateProfile(
      dto.email || undefined,
      dto.name || undefined,
      userId,
    );
  }
}
