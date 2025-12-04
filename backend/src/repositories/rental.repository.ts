import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { MetricsService } from '../metrics/metrics.service';
import { PinoLogger } from 'nestjs-pino';

@Injectable()
export class RentalRepository {
  constructor(
    private readonly prisma: PrismaService,
    private readonly metricsService: MetricsService,
    private readonly logger: PinoLogger,
  ) {
    logger.setContext(RentalRepository.name);
  }

  async getCompletedByUserAndCoworking(roleId: string, coworkingId: number) {
    return this.metricsService.trackDatabaseQuery<any>(
      'rental',
      'find_completed_by_user_coworking',
      'rental_record',
      async () => {
        return this.prisma.rentalRecord.findFirst({
          where: {
            userId: roleId,
            coworkingId: coworkingId,
            status: 'completed',
          },
        });
      },
    );
  }
}
