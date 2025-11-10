import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';

@Injectable()
export class ClientRepository {
  constructor(private readonly prisma: PrismaService) {}

  async getProfile(clientId: string) {
    return this.prisma.user.findUnique({ where: { id: clientId } });
  }

  async findExistEmail(email: string, clientId: string) {
    return this.prisma.user.findFirst({
      where: {
        email: email,
        NOT: { id: clientId },
      },
    });
  }

  async updateProfile(
    email: string | undefined,
    name: string | undefined,
    clientId: string,
  ) {
    return this.prisma.user.update({
      where: { id: clientId },
      data: {
        email: email || undefined,
        name: name || undefined,
      },
    });
  }
}
