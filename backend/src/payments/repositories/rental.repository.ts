import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma.service';
import { MetricsService } from '../../metrics/metrics.service';
import { PinoLogger } from 'nestjs-pino';
import { RentalRecord, Prisma } from '@prisma/client';
import { CreatePaymentDto } from '../../dto/payments.dto';

@Injectable()
export class RentalRepository {
  constructor(
    private readonly prisma: PrismaService,
    private readonly metricsService: MetricsService,
    private readonly logger: PinoLogger,
  ) {
    this.logger.setContext(RentalRepository.name);
  }

  async findById(id: number): Promise<any> {
    return this.metricsService.trackDatabaseQuery(
      'rentals',
      'find_by_id',
      'rental_record',
      async () => {
        return this.prisma.rentalRecord.findUnique({
          where: { id },
          include: { Coworking: true, Payment: true, User: true },
        });
      },
    );
  }

  async findPendingRental(userId: string, coworkingId: number): Promise<any> {
    return this.metricsService.trackDatabaseQuery(
      'rentals',
      'find_pending',
      'rental_record',
      async () => {
        return this.prisma.rentalRecord.findFirst({
          where: { userId, coworkingId, status: 'pending' },
          include: { Payment: true },
        });
      },
    );
  }

  async create(data: Prisma.RentalRecordCreateInput): Promise<RentalRecord> {
    return this.metricsService.trackDatabaseQuery(
      'rentals',
      'create',
      'rental_record',
      async () => {
        return this.prisma.rentalRecord.create({ data });
      },
    );
  }

  async createRentalRecord(
    userId: string,
    coworkingId: number,
    dto: CreatePaymentDto,
  ): Promise<RentalRecord> {
    return this.metricsService.trackDatabaseQuery(
      'rentals',
      'create_rental_record',
      'rental_record',
      async () => {
        this.logger.debug(
          `Создание записи аренды: userId=${userId}, coworkingId=${coworkingId}`,
        );
        return this.prisma.rentalRecord.create({
          data: {
            userId,
            coworkingId,
            date_of_rent: new Date(dto.timeStart),
            time_start: dto.timeStart,
            time_end: dto.timeEnd,
            status: 'pending_payment',
          },
        });
      },
    );
  }

  async createMultiDayRentalRecord(
    userId: string,
    coworkingId: number,
    timeStart: Date,
    timeEnd: Date,
    originalAmount: number,
    cancellationFee: number,
    refundDeadline: Date,
  ): Promise<RentalRecord> {
    return this.metricsService.trackDatabaseQuery(
      'rentals',
      'create_multi_day_rental_record',
      'rental_record',
      async () => {
        this.logger.debug(
          `Создание мульти-дневной аренды: userId=${userId}, coworkingId=${coworkingId}, timeStart=${timeStart}, timeEnd=${timeEnd}`,
        );
        return this.prisma.rentalRecord.create({
          data: {
            userId,
            coworkingId,
            date_of_rent: new Date(timeStart),
            time_start: timeStart,
            time_end: timeEnd,
            status: 'pending_payment',
            isMultiDay: true,
            originalAmount,
            cancellationFee,
            refundDeadline,
          },
        });
      },
    );
  }

  async updateStatus(id: number, status: string): Promise<void> {
    await this.metricsService.trackDatabaseQuery(
      'rentals',
      'update_status',
      'rental_record',
      async () => {
        await this.prisma.rentalRecord.update({
          where: { id },
          data: { status },
        });
      },
    );
  }

  async updateTimeRange(
    id: number,
    timeStart: Date,
    timeEnd: Date,
  ): Promise<void> {
    await this.metricsService.trackDatabaseQuery(
      'rentals',
      'update_time_range',
      'rental_record',
      async () => {
        const rentalDate = new Date(timeStart);
        rentalDate.setHours(0, 0, 0, 0);
        await this.prisma.rentalRecord.update({
          where: { id },
          data: {
            time_start: timeStart,
            time_end: timeEnd,
            date_of_rent: rentalDate,
          },
        });
      },
    );
  }

  async delete(id: number): Promise<void> {
    await this.metricsService.trackDatabaseQuery(
      'rentals',
      'delete',
      'rental_record',
      async () => {
        await this.prisma.rentalRecord.delete({ where: { id } });
      },
    );
  }

  async findActiveRentals(
    coworkingId: number,
    start: Date,
    end: Date,
    excludeId?: number,
  ): Promise<any[]> {
    return this.metricsService.trackDatabaseQuery(
      'rentals',
      'find_active',
      'rental_record',
      async () => {
        const where: any = {
          coworkingId,
          status: { notIn: ['canceled', 'refunded', 'failed'] },
          OR: [
            { time_start: { gte: start, lt: end } },
            { time_end: { gt: start, lte: end } },
            { time_start: { lte: start }, time_end: { gte: end } },
          ],
        };
        if (excludeId) {
          where.NOT = { id: excludeId };
        }
        return this.prisma.rentalRecord.findMany({
          where,
          include: {
            Payment: {
              select: {
                metadata: true,
              },
            },
          },
        });
      },
    );
  }

  async findUserRentalsWithFilters(
    userId: string,
    page: number,
    pageSize: number,
    filters: {
      isCurrent?: boolean;
      search?: string;
      dateFrom?: Date;
      dateTo?: Date;
    },
  ): Promise<{ rentals: any[]; totalCount: number }> {
    return this.metricsService.trackDatabaseQuery(
      'rentals',
      'find_user_with_filters',
      'rental_record',
      async () => {
        const where: any = {
          userId,
          Payment: { some: { paymentStatus: 'succeeded' } },
        };

        if (filters.isCurrent !== undefined) {
          const now = new Date();
          if (filters.isCurrent) {
            where.time_end = { gte: now };
            where.status = { notIn: ['canceled', 'refunded'] };
          } else {
            where.OR = [
              { time_end: { lt: now } },
              { status: { in: ['canceled', 'refunded'] } },
            ];
          }
        } else {
          where.status = {
            in: ['succeeded', 'completed', 'refunded', 'canceled'],
          };
        }

        if (filters.search) {
          where.Coworking = {
            name: { contains: filters.search, mode: 'insensitive' },
          };
        }

        if (filters.dateFrom || filters.dateTo) {
          where.time_start = {};
          if (filters.dateFrom) where.time_start.gte = filters.dateFrom;
          if (filters.dateTo) where.time_start.lte = filters.dateTo;
        }

        const [rentals, totalCount] = await Promise.all([
          this.prisma.rentalRecord.findMany({
            where,
            include: {
              Coworking: { select: { id: true, name: true, price: true } },
              Payment: {
                where: { paymentStatus: 'succeeded' },
                orderBy: { createdAt: 'asc' },
                select: {
                  id: true,
                  paymentId: true,
                  amount: true,
                  createdAt: true,
                  receiptId: true,
                },
              },
            },
            skip: (page - 1) * pageSize,
            take: pageSize,
            orderBy: { time_start: 'desc' },
          }),
          this.prisma.rentalRecord.count({ where }),
        ]);

        return { rentals, totalCount };
      },
    );
  }

  async findRentalByPaymentId(paymentId: string, userId: string): Promise<any> {
    return this.metricsService.trackDatabaseQuery(
      'rentals',
      'find_by_payment_id',
      'rental_record',
      async () => {
        const payment = await this.prisma.payment.findFirst({
          where: { paymentId, RentalRecord: { userId } },
          include: {
            RentalRecord: {
              include: {
                Coworking: true,
                User: true,
                Payment: { orderBy: { createdAt: 'asc' } },
              },
            },
          },
        });
        return payment?.RentalRecord ?? null;
      },
    );
  }

  async findExistingRentalForMerge(
    userId: string,
    coworkingId: number,
    newStart: Date,
    newEnd: Date,
  ): Promise<any> {
    return this.metricsService.trackDatabaseQuery(
      'rentals',
      'find_existing_for_merge',
      'rental_record',
      async () => {
        return this.prisma.rentalRecord.findFirst({
          where: {
            userId,
            coworkingId,
            status: { in: ['completed'] },
            OR: [
              {
                AND: [
                  { time_start: { lte: newEnd } },
                  { time_end: { gte: newStart } },
                ],
              },
              { time_end: { equals: newStart } },
              { time_start: { equals: newEnd } },
            ],
          },
          include: {
            Payment: { orderBy: { createdAt: 'asc' } },
            Coworking: true,
            User: true,
          },
        });
      },
    );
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

  async findRentalWithDetails(rentalId: number): Promise<any> {
    return this.findById(rentalId);
  }

  async findActiveRentalsWithDetails(): Promise<any[]> {
    return this.metricsService.trackDatabaseQuery(
      'rentals',
      'find_active_rentals_with_details',
      'rental_record',
      async () => {
        const now = new Date();
        return this.prisma.rentalRecord.findMany({
          where: {
            status: 'completed',
            time_start: { lte: now },
            time_end: { gte: now },
          },
          include: { Coworking: true, User: true, Payment: true },
        });
      },
    );
  }

  async findByUserAndCoworking(userId: string, coworkingId: number) {
    return this.prisma.rentalRecord.findMany({
      where: {
        userId,
        coworkingId,
      },
    });
  }
}
