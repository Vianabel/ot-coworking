import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { User } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { MetricsService } from '../metrics/metrics.service';
import { PinoLogger } from 'nestjs-pino';

@Injectable()
export class UserRepository {
  constructor(
    private prisma: PrismaService,
    private readonly metricsService: MetricsService,
    private readonly logger: PinoLogger,
  ) {
    logger.setContext(UserRepository.name);
  }

  async getUserByEmail(email: string) {
    return this.metricsService.trackDatabaseQuery<any>(
      'user',
      'find_by_email',
      'user',
      async () => {
        return this.prisma.user.findUnique({ where: { email: email } });
      },
    );
  }

  async getUserByGoogleId(googleId: string) {
    return this.metricsService.trackDatabaseQuery<any>(
      'user',
      'find_by_google_id',
      'user',
      async () => {
        return this.prisma.user.findUnique({ where: { googleId } });
      },
    );
  }

  async getUserByActivationLink(activationLink: string) {
    return this.metricsService.trackDatabaseQuery<any>(
      'user',
      'find_by_activation_link',
      'user',
      async () => {
        return this.prisma.user.findUnique({
          where: { activationLink: activationLink },
        });
      },
    );
  }

  async getUserById(id: string) {
    return this.metricsService.trackDatabaseQuery<any>(
      'user',
      'find_by_id',
      'user',
      async () => {
        return this.prisma.user.findUnique({ where: { id: id } });
      },
    );
  }

  async createUser(
    email: string,
    password: string,
    activationLink?: string,
    isActivated: boolean = false,
    googleId?: string,
  ) {
    return this.metricsService.trackDatabaseQuery<any>(
      'user',
      'create',
      'user',
      async () => {
        return this.prisma.user.create({
          data: {
            email,
            password,
            activationLink,
            isActivated,
            googleId,
          },
        });
      },
    );
  }

  async updateUser(id: string, data: Partial<User>) {
    return this.metricsService.trackDatabaseQuery<any>(
      'user',
      'update',
      'user',
      async () => {
        return this.prisma.user.update({
          where: { id },
          data,
        });
      },
    );
  }

  async updateActivationLink(activationLink: string) {
    return this.metricsService.trackDatabaseQuery<any>(
      'user',
      'update_activation_link',
      'user',
      async () => {
        return this.prisma.user.update({
          where: { activationLink: activationLink },
          data: { isActivated: true },
        });
      },
    );
  }

  async submitPassword(password: string, userId: string): Promise<boolean> {
    return this.metricsService.trackDatabaseQuery<boolean>(
      'user',
      'submit_password',
      'user',
      async () => {
        const user = await this.prisma.user.findUnique({
          where: { id: userId },
          select: { password: true },
        });

        if (!user) {
          return false;
        }

        return await bcrypt.compare(password, user.password);
      },
    );
  }

  async updatePassword(userId: string, hashedPassword: string): Promise<void> {
    return this.metricsService.trackDatabaseQuery(
      'user',
      'update_password',
      'user',
      async () => {
        await this.prisma.user.update({
          where: { id: userId },
          data: { password: hashedPassword },
        });
      },
    );
  }
}
