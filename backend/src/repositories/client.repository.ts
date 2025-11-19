import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { ProfileView } from '../types/client.types';
import * as uuid from 'uuid';
import { EmailService } from '../services/email.service';

@Injectable()
export class ClientRepository {
  constructor(
    private readonly prisma: PrismaService,
    private emailService: EmailService,
  ) {}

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

  async getEmail(userId: string): Promise<string | null> {
    const user = await this.prisma.user.findFirst({
      where: { id: userId },
      select: { email: true },
    });
    return user ? user.email : null;
  }

  async updateEmailStatusAndLink(userId: string, newEmail: string) {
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
        `${process.env.API_URL}/users/activate/${activationLink}`,
      )
      .catch(console.error);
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
