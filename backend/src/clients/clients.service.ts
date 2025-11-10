import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { ClientInfoDto } from '../dto/clients.dto';
import { promises as dns } from 'dns';
import { ClientRepository } from '../repositories/client.repository';

async function emailExists(email: string): Promise<boolean> {
  const domain = email.split('@')[1];
  if (!domain) return false;
  try {
    const mxRecords = await dns.resolveMx(domain);
    return mxRecords && mxRecords.length > 0;
  } catch (error) {
    return false;
  }
}

@Injectable()
export class ClientsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clientRepository: ClientRepository,
  ) {}

  async getProfile(clientId: string) {
    const profile = await this.clientRepository.getProfile(clientId);
    console.log(profile);
    console.log(clientId);
    if (!profile) {
      throw new NotFoundException(`Профиль не найден, ${profile}, ${clientId}`);
    }
    return profile;
  }

  async editProfile(clientId: string, dto: ClientInfoDto) {
    if (dto.email) {
      const isEmailValid = await emailExists(dto.email);
      if (!isEmailValid) {
        throw new BadRequestException(
          'Введённый email недоступен или не существует',
        );
      }

      const existingEmail = await this.clientRepository.findExistEmail(
        dto.email,
        clientId,
      );
      if (existingEmail) {
        throw new BadRequestException('Этот email уже используется');
      }
    }

    return this.clientRepository.updateProfile(
      dto.email || undefined,
      dto.name || undefined,
      clientId,
    );
  }
}
