import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { ProfileView } from '../types/client.types';

@Injectable()
export class ClientRepository {
  constructor(private readonly prisma: PrismaService) {}

  async getProfile(userId: string): Promise<ProfileView | null> {
    return this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        name: true,
        email: true,
      },
    });
  }

  async findExistEmail(email: string, userId: string) {
    return this.prisma.user.findFirst({
      where: {
        email: email,
        NOT: { id: userId },
      },
      select: { id: true },
    });
  }

  async updateProfile(
    email: string | undefined,
    name: string | undefined,
    userId: string,
  ) {
    return this.prisma.user.update({
      where: { id: userId },
      data: {
        email: email || undefined,
        name: name || undefined,
      },
    });
  }
}
