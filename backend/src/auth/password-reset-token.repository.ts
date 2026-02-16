import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { MetricsService } from '../metrics/metrics.service';
import { PinoLogger } from 'nestjs-pino';

@Injectable()
export class PasswordResetTokenRepository {
  constructor(
    private readonly prisma: PrismaService,
    private readonly metricsService: MetricsService,
    private readonly logger: PinoLogger,
  ) {
    this.logger.setContext(PasswordResetTokenRepository.name);
  }

  async create(data: { userId: string; token: string; expiresAt: Date }) {
    return this.metricsService.trackDatabaseQuery(
      'passwordResetToken',
      'create',
      'token',
      async () => {
        return this.prisma.passwordResetToken.create({ data });
      },
    );
  }

  async findValidToken(token: string) {
    return this.metricsService.trackDatabaseQuery(
      'passwordResetToken',
      'find_valid',
      'token',
      async () => {
        return this.prisma.passwordResetToken.findFirst({
          where: {
            token,
            expiresAt: { gt: new Date() },
          },
        });
      },
    );
  }

  async deleteByUserId(userId: string) {
    return this.metricsService.trackDatabaseQuery(
      'passwordResetToken',
      'delete_by_user',
      'token',
      async () => {
        return this.prisma.passwordResetToken.deleteMany({ where: { userId } });
      },
    );
  }
}
