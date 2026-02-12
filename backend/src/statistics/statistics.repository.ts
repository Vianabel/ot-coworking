import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import {
  PeriodDto,
  CoworkingStatsDto,
  CoworkingOccupancyDto,
  PeakHoursDto,
  UserStatsDto,
  UserConversionDto,
  CoworkingRatingDto,
  TimeOccupancyDto,
  FeedbackStatsDto,
  TextAnalyticsDto,
  RawDataExportDto,
} from '../dto/statistics.dto';
import { russianStopWords, englishStopWords } from './stopWords';

@Injectable()
export class StatisticsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async getRevenueOverview(dto: PeriodDto) {
    const whereCondition = this.buildDateCondition(dto);

    return this.prisma.payment.aggregate({
      _sum: { amount: true },
      where: {
        ...whereCondition,
        paymentStatus: 'succeeded',
      },
    });
  }

  async getRevenueTrend(dto: PeriodDto) {
    const whereCondition = this.buildDateCondition(dto);

    const payments = await this.prisma.payment.findMany({
      where: {
        ...whereCondition,
        paymentStatus: 'succeeded',
      },
      include: {
        RentalRecord: {
          select: { date_of_rent: true },
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    return this.groupPaymentsByPeriod(payments, dto.period || 'month');
  }

  async getAverageTicket(dto: PeriodDto) {
    const whereCondition = this.buildDateCondition(dto);

    const result = await this.prisma.payment.aggregate({
      _avg: { amount: true },
      _count: { id: true },
      where: {
        ...whereCondition,
        paymentStatus: 'succeeded',
      },
    });

    return {
      average: result._avg.amount || 0,
      totalBookings: result._count.id,
    };
  }

  async getProfitableDays(dto: PeriodDto) {
    const whereCondition = this.buildDateCondition(dto);

    const payments = await this.prisma.payment.findMany({
      where: {
        ...whereCondition,
        paymentStatus: 'succeeded',
      },
      include: {
        RentalRecord: {
          select: { date_of_rent: true },
        },
      },
    });

    return this.groupByDayOfWeek(payments);
  }

  async getTopCoworkingsByRevenue(dto: CoworkingStatsDto) {
    const whereCondition = this.buildDateCondition(dto);

    const coworkings = await this.prisma.coworking.findMany({
      include: {
        Pictures: { take: 1 },
        Location: true,
        _count: {
          select: {
            RentalRecords: true,
          },
        },
        RentalRecords: {
          where: {
            Payment: {
              some: {
                paymentStatus: 'succeeded',
                ...whereCondition,
              },
            },
          },
          select: {
            Payment: {
              select: { amount: true },
            },
          },
        },
      },
      orderBy: {
        RentalRecords: {
          _count: 'desc',
        },
      },
      take: dto.limit || 10,
    });

    return coworkings.map((cw) => {
      const sum = cw.RentalRecords.flatMap((r) => r.Payment ?? []).reduce(
        (acc, p) => acc + (p?.amount ?? 0),
        0,
      );

      return {
        ...cw,
        paymentsSum: sum,
      };
    });
  }

  async getBookingStatusStats(dto: PeriodDto) {
    const whereCondition = this.buildDateCondition(dto, 'date_of_rent');

    const statusStats = await this.prisma.rentalRecord.groupBy({
      by: ['status'],
      _count: { id: true },
      where: whereCondition,
    });

    const total = statusStats.reduce((sum, stat) => sum + stat._count.id, 0);

    return statusStats.map((stat) => ({
      status: stat.status,
      count: stat._count.id,
      percentage: total > 0 ? (stat._count.id / total) * 100 : 0,
    }));
  }

  async getMonthlyRevenue() {
    const payments = await this.prisma.payment.findMany({
      where: { paymentStatus: 'succeeded' },
      select: { amount: true, createdAt: true },
    });

    return this.groupByMonth(payments);
  }

  async getBookingConversion(dto: PeriodDto) {
    const whereCondition = this.buildDateCondition(dto, 'date_of_rent');

    const [totalBookings, completedBookings] = await Promise.all([
      this.prisma.rentalRecord.count({
        where: whereCondition,
      }),
      this.prisma.rentalRecord.count({
        where: {
          ...whereCondition,
          status: 'completed',
        },
      }),
    ]);

    return {
      totalBookings,
      completedBookings,
      conversionRate:
        totalBookings > 0 ? (completedBookings / totalBookings) * 100 : 0,
    };
  }

  async getRentalCount(dto: PeriodDto) {
    const whereCondition = this.buildDateCondition(dto, 'date_of_rent');

    const [total, byStatus] = await Promise.all([
      this.prisma.rentalRecord.count({ where: whereCondition }),
      this.prisma.rentalRecord.groupBy({
        by: ['status'],
        _count: { id: true },
        where: whereCondition,
      }),
    ]);

    return {
      total,
      byStatus: byStatus.map((item) => ({
        status: item.status,
        count: item._count.id,
      })),
    };
  }

  async getCoworkingOccupancy(dto: CoworkingOccupancyDto) {
    const whereCondition = this.buildDateCondition(dto, 'date_of_rent');

    if (dto.coworkingId) {
      whereCondition.coworkingId = dto.coworkingId;
    }

    const rentals = await this.prisma.rentalRecord.findMany({
      where: {
        ...whereCondition,
        status: 'completed',
      },
      include: {
        Coworking: {
          select: {
            id: true,
            name: true,
            openingTime: true,
            closingTime: true,
          },
        },
      },
    });

    return this.calculateOccupancy(rentals, dto);
  }

  async getPeakHours(dto: PeakHoursDto) {
    const whereCondition = this.buildDateCondition(dto, 'date_of_rent');

    if (dto.coworkingId) {
      whereCondition.coworkingId = dto.coworkingId;
    }

    const rentals = await this.prisma.rentalRecord.findMany({
      where: whereCondition,
      select: {
        time_start: true,
        time_end: true,
      },
    });

    return this.calculatePeakHours(rentals, dto.byHour);
  }

  async getAverageRentalDuration(dto: PeriodDto) {
    const whereCondition = this.buildDateCondition(dto, 'date_of_rent');

    const rentals = await this.prisma.rentalRecord.findMany({
      where: {
        ...whereCondition,
        status: 'completed',
      },
      select: {
        time_start: true,
        time_end: true,
      },
    });

    return this.calculateAverageDuration(rentals);
  }

  async getRentalStatusBreakdown(dto: PeriodDto) {
    const whereCondition = this.buildDateCondition(dto, 'date_of_rent');

    const statusStats = await this.prisma.rentalRecord.groupBy({
      by: ['status'],
      _count: { id: true },
      where: whereCondition,
    });

    const total = statusStats.reduce((sum, stat) => sum + stat._count.id, 0);

    return {
      total,
      breakdown: statusStats.map((stat) => ({
        status: stat.status,
        count: stat._count.id,
        percentage: total > 0 ? (stat._count.id / total) * 100 : 0,
      })),
    };
  }

  async getRentalSeasonality(dto: PeriodDto) {
    const whereCondition = this.buildDateCondition(dto, 'date_of_rent');

    const rentals = await this.prisma.rentalRecord.findMany({
      where: whereCondition,
      select: {
        date_of_rent: true,
        status: true,
      },
    });

    return this.analyzeSeasonality(rentals);
  }

  async getNewUsers(dto: UserStatsDto) {
    const whereCondition = this.buildDateCondition(dto, 'createdAt');

    const [total, dailyStats, growth] = await Promise.all([
      this.prisma.user.count({ where: whereCondition }),
      this.getNewUsersDailyStats(dto),
      this.calculateUserGrowth(dto),
    ]);

    return {
      total,
      dailyStats,
      growth,
    };
  }

  async getActiveUsers(dto: UserStatsDto) {
    const whereCondition = this.buildDateCondition(dto, 'createdAt');

    const activeUsers = await this.prisma.user.findMany({
      where: whereCondition,
      include: {
        RentalRecord: {
          select: { id: true, date_of_rent: true, status: true },
        },
        _count: {
          select: {
            RentalRecord: {
              where: {
                status: 'completed',
              },
            },
          },
        },
      },
    });

    const minBookings = dto.minBookings || 2;
    const filteredUsers = activeUsers.filter(
      (user) => user._count.RentalRecord >= minBookings,
    );

    const activityLevels = this.calculateActivityLevels(activeUsers);

    return {
      total: filteredUsers.length,
      minBookings,
      users: dto.detailed
        ? this.formatUserDetails(filteredUsers)
        : filteredUsers.length,
      activityLevels: {
        low: activityLevels.low.count,
        medium: activityLevels.medium.count,
        high: activityLevels.high.count,
      },
    };
  }

  async getTopUsersByBookings(dto: UserStatsDto) {
    const whereCondition = this.buildDateCondition(
      dto,
      'RentalRecord.date_of_rent',
    );

    const users = await this.prisma.user.findMany({
      where: {
        RentalRecord: {
          some: whereCondition.RentalRecord?.date_of_rent
            ? { date_of_rent: whereCondition.RentalRecord.date_of_rent }
            : undefined,
        },
      },
      include: {
        RentalRecord: {
          where: whereCondition.RentalRecord?.date_of_rent
            ? { date_of_rent: whereCondition.RentalRecord.date_of_rent }
            : {},
          select: {
            id: true,
            date_of_rent: true,
            status: true,
            Coworking: {
              select: {
                name: true,
                price: true,
              },
            },
          },
        },
        _count: {
          select: {
            RentalRecord: true,
          },
        },
      },
      orderBy: {
        RentalRecord: {
          _count: 'desc',
        },
      },
      take: dto.limit || 10,
    });

    const paymentsWhere: any = {
      paymentStatus: 'succeeded',
      RentalRecord: {
        status: 'completed',
      },
    };

    if (whereCondition.RentalRecord?.date_of_rent) {
      paymentsWhere.RentalRecord.date_of_rent =
        whereCondition.RentalRecord.date_of_rent;
    }

    const payments = await this.prisma.payment.findMany({
      where: paymentsWhere,
      select: {
        amount: true,
        RentalRecord: {
          select: {
            userId: true,
          },
        },
      },
    });

    const sumsByUser = payments.reduce<Record<string, number>>((acc, p) => {
      const userId = String(p.RentalRecord?.userId ?? '');
      if (!userId) return acc;
      acc[userId] = (acc[userId] || 0) + (p.amount ?? 0);
      return acc;
    }, {});

    const result = users.map((user) => {
      const totalSpent = sumsByUser[String(user.id)] || 0;

      const firstBooking =
        (user.RentalRecord?.length ?? 0) > 0
          ? new Date(
              Math.min(
                ...user.RentalRecord.map((r) =>
                  new Date(r.date_of_rent).getTime(),
                ),
              ),
            )
          : null;

      const lastBooking =
        (user.RentalRecord?.length ?? 0) > 0
          ? new Date(
              Math.max(
                ...user.RentalRecord.map((r) =>
                  new Date(r.date_of_rent).getTime(),
                ),
              ),
            )
          : null;

      return {
        id: user.id,
        name: user.name,
        email: user.email,
        totalBookings: user._count?.RentalRecord ?? 0,
        totalSpent,
        firstBooking,
        lastBooking,
        favoriteCoworkings: this.getFavoriteCoworkings(user.RentalRecord ?? []),
      };
    });

    return result.sort((a, b) => b.totalSpent - a.totalSpent);
  }

  async getUserConversion(dto: UserConversionDto) {
    const whereCondition = this.buildDateCondition(dto, 'createdAt');

    const [registeredUsers, usersWithBookings] = await Promise.all([
      this.prisma.user.findMany({
        where: whereCondition,
        select: {
          id: true,
          createdAt: true,
          isActivated: true,
        },
      }),

      this.prisma.user.findMany({
        where: {
          ...whereCondition,
          RentalRecord: {
            some: {
              date_of_rent: {
                gte: dto.startDate ? new Date(dto.startDate) : undefined,
                lte: dto.endDate
                  ? new Date(
                      new Date(dto.endDate).getTime() +
                        (dto.conversionWindow || 30) * 24 * 60 * 60 * 1000,
                    )
                  : undefined,
              },
            },
          },
        },
        select: {
          id: true,
          createdAt: true,
          RentalRecord: {
            take: 1,
            orderBy: { date_of_rent: 'asc' },
            select: { date_of_rent: true },
          },
        },
      }),
    ]);

    const totalRegistered = registeredUsers.length;
    const convertedUsers = usersWithBookings.length;
    const conversionRate =
      totalRegistered > 0 ? (convertedUsers / totalRegistered) * 100 : 0;

    const timeToFirstBooking =
      this.calculateTimeToFirstBooking(usersWithBookings);

    return {
      totalRegistered,
      convertedUsers,
      conversionRate: Math.round(conversionRate * 100) / 100,
      conversionWindow: dto.conversionWindow || 30,
      averageTimeToFirstBooking: timeToFirstBooking.averageDays,
      timeDistribution: timeToFirstBooking.distribution,
      activatedUsers: registeredUsers.filter((user) => user.isActivated).length,
      activatedConversion: await this.calculateActivatedUserConversion(
        registeredUsers,
        usersWithBookings,
      ),
    };
  }

  async getCoworkingsByBookings(dto: CoworkingStatsDto) {
    const whereCondition = this.buildDateCondition(
      dto,
      'RentalRecord.date_of_rent',
    );
    const baseWhere = dto.coworkingId ? { id: dto.coworkingId } : {};

    const coworkings = await this.prisma.coworking.findMany({
      where: baseWhere,
      include: {
        Pictures: { take: 1 },
        Location: true,
        Category: true,
        RentalRecords: {
          where: {
            ...(whereCondition.RentalRecord?.date_of_rent && {
              date_of_rent: whereCondition.RentalRecord.date_of_rent,
            }),
            status: 'completed',
          },
          select: {
            id: true,
          },
        },
      },
      orderBy: {
        RentalRecords: {
          _count: dto.sort === 'asc' ? 'asc' : 'desc',
        },
      },
      take: dto.limit,
    });

    const paymentsWhere: any = {
      paymentStatus: 'succeeded',
      RentalRecord: {
        status: 'completed',
        ...(whereCondition.RentalRecord?.date_of_rent && {
          date_of_rent: whereCondition.RentalRecord.date_of_rent,
        }),
      },
    };

    const payments = await this.prisma.payment.findMany({
      where: paymentsWhere,
      select: {
        amount: true,
        RentalRecord: {
          select: { coworkingId: true },
        },
      },
    });

    const revenueByCoworking: Record<number, number> = {};
    for (const p of payments) {
      const id = p.RentalRecord.coworkingId;
      revenueByCoworking[id] = (revenueByCoworking[id] || 0) + (p.amount ?? 0);
    }

    const result = coworkings.map((cw) => ({
      id: cw.id,
      name: cw.name,
      city: cw.Location?.city ?? null,
      category: cw.Category?.name ?? null,
      image: cw.Pictures[0]?.linkToPicture ?? null,
      totalBookings: cw.RentalRecords.length,
      totalRevenue: revenueByCoworking[cw.id] || 0,
      avgRating: cw.avgRating,
      userFavorite: cw.userFavorite || 0,
      status: cw.status,
    }));

    result.sort((a, b) => {
      const dir = dto.sort === 'asc' ? 1 : -1;
      return dir * (a.totalBookings - b.totalBookings);
    });

    return result;
  }

  async getCoworkingsByRevenue(dto: CoworkingStatsDto) {
    const whereCondition = this.buildDateCondition(
      dto,
      'RentalRecord.date_of_rent',
    );
    const baseWhere = dto.coworkingId ? { id: dto.coworkingId } : {};

    const coworkings = await this.prisma.coworking.findMany({
      where: baseWhere,
      include: {
        Pictures: { take: 1 },
        Location: true,
        Category: true,
        RentalRecords: {
          where: {
            ...(whereCondition.RentalRecord?.date_of_rent && {
              date_of_rent: whereCondition.RentalRecord.date_of_rent,
            }),
            status: 'completed',
          },
          include: {
            Payment: true,
          },
        },
      },
      take: dto.limit,
      orderBy: {
        RentalRecords: {
          _count: dto.sort === 'asc' ? 'asc' : 'desc',
        },
      },
    });

    const coworkingsWithRevenue = coworkings.map((cw: any) => {
      const totalRevenue = (cw.RentalRecords ?? []).reduce(
        (sum: number, record: any) => {
          const payments = record.Payment ?? [];
          const recordRevenue = payments
            .filter((p: any) => p.paymentStatus === 'succeeded')
            .reduce((s: number, p: any) => s + (p.amount ?? 0), 0);
          return sum + recordRevenue;
        },
        0,
      );

      return {
        id: cw.id,
        name: cw.name,
        city: cw.Location?.city ?? null,
        category: cw.Category?.name ?? null,
        image: cw.Pictures?.[0]?.linkToPicture ?? null,
        totalRevenue,
        bookingCount: (cw.RentalRecords ?? []).length,
        avgRating: cw.avgRating,
        userFavorite: cw.userFavorite ?? 0,
        status: cw.status,
      };
    });

    return coworkingsWithRevenue.sort((a: any, b: any) =>
      dto.sort === 'asc'
        ? a.totalRevenue - b.totalRevenue
        : b.totalRevenue - a.totalRevenue,
    );
  }

  async getCoworkingsByRating(dto: CoworkingRatingDto) {
    const whereCondition: any = {};

    if (dto.activeOnly) whereCondition.status = true;
    if (dto.coworkingId) whereCondition.id = dto.coworkingId;

    const coworkings = await this.prisma.coworking.findMany({
      where: whereCondition,
      include: {
        Pictures: { take: 1 },
        Location: true,
        Category: true,
        Feedback: {
          where:
            dto.startDate || dto.endDate
              ? {
                  dateOfFeedback: {
                    ...(dto.startDate && { gte: new Date(dto.startDate) }),
                    ...(dto.endDate && { lte: new Date(dto.endDate) }),
                  },
                }
              : undefined,
          select: { rating: true, dateOfFeedback: true },
        },
      },
      take: dto.limit,
    });

    const ratedCoworkings = coworkings.map((coworking) => {
      const feedbacks = coworking.Feedback ?? [];
      const avgRating =
        feedbacks.length > 0
          ? feedbacks.reduce((sum, f) => sum + f.rating, 0) / feedbacks.length
          : 0;

      return {
        id: coworking.id,
        name: coworking.name,
        city: coworking.Location?.city ?? null,
        category: coworking.Category?.name ?? null,
        image: coworking.Pictures?.[0]?.linkToPicture ?? null,
        avgRating: Math.round(avgRating * 100) / 100,
        ratingCount: feedbacks.length,
        totalRating: coworking.avgRating,
        userFavorite: coworking.userFavorite || 0,
        status: coworking.status,
      };
    });

    const minReviews = dto.minReviews ?? 0;

    const filtered =
      minReviews > 0
        ? ratedCoworkings.filter((c) => c.ratingCount >= minReviews)
        : ratedCoworkings;

    return filtered.sort((a, b) => b.avgRating - a.avgRating);
  }

  async getCoworkingsByFavorites(dto: CoworkingStatsDto) {
    const whereCondition: any = {};

    if (dto.coworkingId) {
      whereCondition.id = dto.coworkingId;
    }

    const coworkings = await this.prisma.coworking.findMany({
      where: whereCondition,
      include: {
        Pictures: { take: 1 },
        Location: true,
        Category: true,
        RentalRecords: {
          where: {
            status: 'completed',
          },
          select: {
            id: true,
          },
        },
      },
      orderBy: {
        userFavorite: dto.sort === 'asc' ? 'asc' : 'desc',
      },
      take: dto.limit,
    });

    return coworkings.map((cw: any) => ({
      id: cw.id,
      name: cw.name,
      city: cw.Location?.city ?? null,
      category: cw.Category?.name ?? null,
      image: cw.Pictures?.[0]?.linkToPicture ?? null,
      favoritesCount: cw.userFavorite ?? 0,
      bookingCount: (cw.RentalRecords ?? []).length,
      avgRating: cw.avgRating,
      status: cw.status,
    }));
  }

  async getTimeOccupancy(dto: TimeOccupancyDto) {
    const whereCondition = this.buildDateCondition(dto, 'date_of_rent');

    if (dto.coworkingId) {
      whereCondition.coworkingId = dto.coworkingId;
    }

    const rentals = await this.prisma.rentalRecord.findMany({
      where: {
        ...whereCondition,
        status: 'completed',
      },
      select: {
        time_start: true,
        time_end: true,
        Coworking: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    return this.calculateTimeOccupancy(rentals, dto);
  }

  async getCoworkingsSummary(dto: PeriodDto) {
    const [byBookings, byRevenue, byRating, byFavorites] = await Promise.all([
      this.getCoworkingsByBookings({ ...dto, limit: 5 }),
      this.getCoworkingsByRevenue({ ...dto, limit: 5 }),
      this.getCoworkingsByRating({ ...dto, limit: 5, minReviews: 3 }),
      this.getCoworkingsByFavorites({ ...dto, limit: 5 }),
    ]);

    const totalStats = await this.prisma.coworking.aggregate({
      _count: { id: true },
      _avg: {
        avgRating: true,
        price: true,
        capacity: true,
      },
      where: {
        status: true,
      },
    });

    return {
      topByBookings: byBookings,
      topByRevenue: byRevenue,
      topByRating: byRating,
      topByFavorites: byFavorites,
      overallStats: {
        totalCoworkings: totalStats._count.id,
        averageRating: Math.round((totalStats._avg.avgRating || 0) * 100) / 100,
        averagePrice: Math.round((totalStats._avg.price || 0) * 100) / 100,
        averageCapacity: Math.round(totalStats._avg.capacity || 0),
      },
    };
  }

  async getAverageRating(dto: FeedbackStatsDto) {
    const whereCondition = this.buildDateCondition(dto, 'dateOfFeedback');

    if (dto.coworkingId) {
      whereCondition.coworkingId = dto.coworkingId;
    }

    if (dto.minRating !== undefined) {
      whereCondition.rating = { ...whereCondition.rating, gte: dto.minRating };
    }

    if (dto.maxRating !== undefined) {
      whereCondition.rating = { ...whereCondition.rating, lte: dto.maxRating };
    }

    const result = await this.prisma.feedback.aggregate({
      _avg: { rating: true },
      _count: { id: true },
      where: whereCondition,
    });

    const ratingDistribution = await this.getRatingDistribution(whereCondition);

    return {
      averageRating: Math.round((result._avg.rating || 0) * 100) / 100,
      totalReviews: result._count.id,
      ratingDistribution,
      period: dto,
    };
  }

  async getRatingTrend(dto: FeedbackStatsDto) {
    const whereCondition = this.buildDateCondition(dto, 'dateOfFeedback');

    if (dto.coworkingId) {
      whereCondition.coworkingId = dto.coworkingId;
    }

    const feedbacks = await this.prisma.feedback.findMany({
      where: whereCondition,
      select: {
        rating: true,
        dateOfFeedback: true,
      },
      orderBy: { dateOfFeedback: 'asc' },
    });

    return this.groupRatingsByPeriod(feedbacks, dto.period);
  }

  async getRatingDistribution(dto: FeedbackStatsDto) {
    let whereCondition: any = {};

    if (dto.startDate !== undefined || dto.endDate !== undefined) {
      whereCondition = this.buildDateCondition(dto, 'dateOfFeedback');
      if (dto.coworkingId) {
        whereCondition.coworkingId = dto.coworkingId;
      }
    } else {
      whereCondition = dto;
    }

    const distribution = await this.prisma.feedback.groupBy({
      by: ['rating'],
      _count: { id: true },
      where:
        Object.keys(whereCondition).length > 0 ? whereCondition : undefined,
      orderBy: { rating: 'desc' },
    });

    const total = distribution.reduce((sum, item) => sum + item._count.id, 0);

    return distribution.map((item) => ({
      rating: item.rating,
      count: item._count.id,
      percentage:
        total > 0 ? Math.round((item._count.id / total) * 100 * 100) / 100 : 0,
      stars: '⭐'.repeat(item.rating),
    }));
  }

  async getReviewsByCoworking(dto: FeedbackStatsDto) {
    const whereCondition = this.buildDateCondition(dto, 'dateOfFeedback');

    const coworkings = await this.prisma.coworking.findMany({
      where: dto.coworkingId ? { id: dto.coworkingId } : {},
      include: {
        Pictures: { take: 1 },
        Location: true,
        Category: true,
        Feedback: {
          where: Object.keys(whereCondition).length
            ? whereCondition
            : undefined,
          select: {
            rating: true,
          },
        },
      },
      orderBy: {
        Feedback: {
          _count: 'desc',
        },
      },
      take: dto.limit,
    });

    return coworkings
      .map((cw: any) => {
        const feedbacks: { rating: number }[] = cw.Feedback ?? [];
        const totalReviews = feedbacks.length;

        const avg =
          totalReviews > 0
            ? feedbacks.reduce((s, f) => s + (f.rating ?? 0), 0) / totalReviews
            : 0;

        return {
          id: cw.id,
          name: cw.name,
          city: cw.Location?.city ?? null,
          category: cw.Category?.name ?? null,
          image: cw.Pictures?.[0]?.linkToPicture ?? null,
          totalReviews,
          averageRating: Math.round(avg * 100) / 100,
          userFavorite: cw.userFavorite ?? 0,
          status: cw.status,
        };
      })
      .filter((c: any) => c.totalReviews > 0);
  }

  async getTextAnalytics(dto: TextAnalyticsDto) {
    const whereCondition = this.buildDateCondition(dto, 'dateOfFeedback');

    if (dto.coworkingId) {
      whereCondition.coworkingId = dto.coworkingId;
    }

    if (dto.rating) {
      whereCondition.rating = dto.rating;
    }

    const feedbacks = await this.prisma.feedback.findMany({
      where: whereCondition,
      select: {
        feedbackText: true,
        rating: true,
        dateOfFeedback: true,
        Coworking: {
          select: {
            name: true,
          },
        },
      },
    });

    return this.analyzeFeedbackText(feedbacks, dto);
  }

  async getFeedbackSummary(dto: FeedbackStatsDto) {
    const [
      averageRating,
      ratingTrend,
      distribution,
      reviewsByCoworking,
      textAnalytics,
    ] = await Promise.all([
      this.getAverageRating(dto),
      this.getRatingTrend(dto),
      this.getRatingDistribution(dto),
      this.getReviewsByCoworking({ ...dto, limit: 5 }),
      this.getTextAnalytics({ ...dto, topWords: 10 }),
    ]);

    return {
      overview: averageRating,
      trend: ratingTrend,
      distribution,
      topCoworkings: reviewsByCoworking,
      popularWords: textAnalytics.topWords,
    };
  }

  private groupPaymentsByPeriod(payments: any[], period: string) {
    const groups: Record<string, { revenue: number; count: number }> = {};

    payments.forEach((payment) => {
      const date = new Date(
        payment.RentalRecord?.date_of_rent || payment.createdAt,
      );
      let key: string;

      if (period === 'day') {
        key = date.toISOString().split('T')[0];
      } else if (period === 'week') {
        const week = this.getWeekNumber(date);
        key = `${date.getFullYear()}-W${week}`;
      } else if (period === 'quarter') {
        const quarter = Math.ceil((date.getMonth() + 1) / 3);
        key = `${date.getFullYear()}-Q${quarter}`;
      } else {
        key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      }

      if (!groups[key]) groups[key] = { revenue: 0, count: 0 };
      groups[key].revenue += payment.amount || 0;
      groups[key].count += 1;
    });

    return Object.entries(groups)
      .map(([period, data]) => ({
        period,
        revenue: data.revenue,
        count: data.count,
      }))
      .sort((a, b) => a.period.localeCompare(b.period));
  }

  private groupByDayOfWeek(payments: any[]) {
    const days = [
      'Sunday',
      'Monday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
      'Saturday',
    ];
    const revenueByDay = Array(7).fill(0);
    const countByDay = Array(7).fill(0);

    payments.forEach((payment) => {
      const day = new Date(
        payment.RentalRecord?.date_of_rent || payment.createdAt,
      ).getDay();
      revenueByDay[day] += payment.amount || 0;
      countByDay[day] += 1;
    });

    return days.map((dayName, index) => ({
      day: dayName,
      dayOfWeek: index,
      revenue: revenueByDay[index],
      count: countByDay[index],
    }));
  }

  private groupByMonth(payments: any[]) {
    const months: Record<string, number> = {};

    payments.forEach((payment) => {
      const date = new Date(payment.createdAt);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

      if (!months[key]) months[key] = 0;
      months[key] += payment.amount || 0;
    });

    return Object.entries(months)
      .map(([month, revenue]) => ({
        month,
        revenue,
      }))
      .sort((a, b) => a.month.localeCompare(b.month));
  }

  private calculateOccupancy(rentals: any[], dto: CoworkingOccupancyDto) {
    const coworkingMap = new Map();

    rentals.forEach((rental) => {
      const { Coworking, time_start, time_end } = rental;

      if (!coworkingMap.has(Coworking.id)) {
        coworkingMap.set(Coworking.id, {
          coworkingId: Coworking.id,
          coworkingName: Coworking.name,
          totalBookedMinutes: 0,
          rentalCount: 0,
          openingTime: Coworking.openingTime,
          closingTime: Coworking.closingTime,
        });
      }

      const coworkingData = coworkingMap.get(Coworking.id);
      const duration =
        (new Date(time_end).getTime() - new Date(time_start).getTime()) /
        (1000 * 60);

      coworkingData.totalBookedMinutes += duration;
      coworkingData.rentalCount++;
    });

    const result = Array.from(coworkingMap.values()).map((data: any) => {
      const openingTime = new Date(data.openingTime);
      const closingTime = new Date(data.closingTime);

      const openingHours = openingTime.getHours();
      const openingMinutes = openingTime.getMinutes();
      const closingHours = closingTime.getHours();
      const closingMinutes = closingTime.getMinutes();

      let dailyOperatingMinutes =
        closingHours * 60 +
        closingMinutes -
        (openingHours * 60 + openingMinutes);

      if (dailyOperatingMinutes <= 0) {
        dailyOperatingMinutes += 24 * 60;
      }

      if (dailyOperatingMinutes <= 0) {
        dailyOperatingMinutes = 12 * 60;
      }

      let days = 30;
      if (dto.startDate && dto.endDate) {
        const start = new Date(dto.startDate);
        const end = new Date(dto.endDate);
        days =
          Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) +
          1;
      }

      const totalAvailableMinutes = dailyOperatingMinutes * days;
      const occupancyRate =
        totalAvailableMinutes > 0
          ? (data.totalBookedMinutes / totalAvailableMinutes) * 100
          : 0;

      return {
        ...data,
        dailyOperatingMinutes,
        totalAvailableMinutes,
        occupancyRate: Math.min(Math.round(occupancyRate * 100) / 100, 100),
        averageDuration:
          data.rentalCount > 0 ? data.totalBookedMinutes / data.rentalCount : 0,
      };
    });

    return dto.detailed
      ? result
      : result.map((item) => ({
          coworkingId: item.coworkingId,
          coworkingName: item.coworkingName,
          occupancyRate: item.occupancyRate,
          rentalCount: item.rentalCount,
        }));
  }

  private calculatePeakHours(rentals: any[], byHour = true) {
    const timeSlots = new Map<string, number>();
    const interval = byHour ? 60 : 30;

    rentals.forEach((rental) => {
      const start = new Date(rental.time_start);
      const end = new Date(rental.time_end);

      if (!isFinite(start.getTime()) || !isFinite(end.getTime())) return;

      const current = new Date(start);

      while (current < end) {
        const slotKey = this.getTimeSlotKey(current, byHour);
        timeSlots.set(slotKey, (timeSlots.get(slotKey) || 0) + 1);

        current.setMinutes(current.getMinutes() + interval);
      }
    });

    return Array.from(timeSlots.entries())
      .map(([timeSlot, count]) => ({ timeSlot, count }))
      .sort((a, b) => b.count - a.count);
  }

  private calculateAverageDuration(rentals: any[]) {
    if (rentals.length === 0)
      return { averageMinutes: 0, averageHours: 0, totalRentals: 0 };

    const totalMinutes = rentals.reduce((sum, rental) => {
      const start = new Date(rental.time_start);
      const end = new Date(rental.time_end);
      if (!isFinite(start.getTime()) || !isFinite(end.getTime())) return sum;
      return sum + (end.getTime() - start.getTime()) / (1000 * 60);
    }, 0);

    const averageMinutes = totalMinutes / rentals.length;

    return {
      averageMinutes: Math.round(averageMinutes * 100) / 100,
      averageHours: Math.round((averageMinutes / 60) * 100) / 100,
      totalRentals: rentals.length,
      distribution: this.getDurationDistribution(rentals),
    };
  }

  private analyzeSeasonality(rentals: any[]) {
    const monthlyData = new Map<string, number>();
    const weeklyData = new Map<string, number>();
    const dailyData = new Map<number, number>();

    rentals.forEach((rental) => {
      const date = new Date(rental.date_of_rent);

      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      monthlyData.set(monthKey, (monthlyData.get(monthKey) || 0) + 1);

      const weekKey = this.getWeekNumber(date);
      weeklyData.set(weekKey, (weeklyData.get(weekKey) || 0) + 1);

      const dayKey = date.getDay();
      dailyData.set(dayKey, (dailyData.get(dayKey) || 0) + 1);
    });

    return {
      monthly: Array.from(monthlyData.entries())
        .map(([month, count]) => ({
          month,
          count,
        }))
        .sort((a, b) => a.month.localeCompare(b.month)),
      weekly: Array.from(weeklyData.entries()).map(([week, count]) => ({
        week,
        count,
      })),
      daily: Array.from(dailyData.entries()).map(([day, count]) => ({
        day: this.getDayName(day),
        count,
      })),
    };
  }

  private getDurationDistribution(rentals: any[]) {
    const distribution: Record<string, number> = {
      '0-1h': 0,
      '1-2h': 0,
      '2-4h': 0,
      '4-8h': 0,
      '8h+': 0,
    };

    rentals.forEach((rental) => {
      const start = new Date(rental.time_start);
      const end = new Date(rental.time_end);
      if (!isFinite(start.getTime()) || !isFinite(end.getTime())) return;
      const hours = (end.getTime() - start.getTime()) / (1000 * 60 * 60);

      if (hours <= 1) distribution['0-1h']++;
      else if (hours <= 2) distribution['1-2h']++;
      else if (hours <= 4) distribution['2-4h']++;
      else if (hours <= 8) distribution['4-8h']++;
      else distribution['8h+']++;
    });

    return distribution;
  }

  private getWeekNumber(date: Date): string {
    const firstDayOfYear = new Date(date.getFullYear(), 0, 1);
    const pastDaysOfYear =
      (date.getTime() - firstDayOfYear.getTime()) / 86400000;
    const week = Math.ceil((pastDaysOfYear + firstDayOfYear.getDay() + 1) / 7);
    return `${date.getFullYear()}-W${String(week).padStart(2, '0')}`;
  }

  private getDayName(dayIndex: number): string {
    const days = [
      'Sunday',
      'Monday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
      'Saturday',
    ];
    return days[dayIndex];
  }

  private async getNewUsersDailyStats(dto: UserStatsDto) {
    const whereCondition = this.buildDateCondition(dto, 'createdAt');

    const users = await this.prisma.user.findMany({
      where: whereCondition,
      select: {
        createdAt: true,
        isActivated: true,
        role: true,
      },
      orderBy: { createdAt: 'asc' },
    });

    type DayStats = {
      total: number;
      activated: number;
      administrators: number;
      regular: number;
    };

    const dailyGroups: Record<string, DayStats> = {};

    users.forEach((user) => {
      const date = user.createdAt.toISOString().split('T')[0];

      if (!dailyGroups[date]) {
        dailyGroups[date] = {
          total: 0,
          activated: 0,
          administrators: 0,
          regular: 0,
        };
      }

      dailyGroups[date].total += 1;
      if (user.isActivated) dailyGroups[date].activated += 1;
      if (user.role === 'administrator') dailyGroups[date].administrators += 1;
      if (user.role === 'user') dailyGroups[date].regular += 1;
    });

    return Object.entries(dailyGroups).map(([date, stats]) => ({
      date,
      total: stats.total,
      count: stats.total,
      activated: stats.activated,
      administrators: stats.administrators,
      regular: stats.regular,
    }));
  }

  private async calculateUserGrowth(dto: UserStatsDto) {
    if (!dto.startDate)
      return {
        percentage: 0,
        currentPeriod: 0,
        previousPeriod: 0,
        absoluteGrowth: 0,
      };

    const previousPeriodStart = new Date(dto.startDate);
    const previousPeriodEnd = new Date(dto.startDate);

    const periodLength = dto.endDate
      ? new Date(dto.endDate).getTime() - new Date(dto.startDate).getTime()
      : 30 * 24 * 60 * 60 * 1000;

    previousPeriodStart.setTime(previousPeriodStart.getTime() - periodLength);
    previousPeriodEnd.setTime(previousPeriodEnd.getTime() - 1);

    const [currentCount, previousCount] = await Promise.all([
      this.prisma.user.count({
        where: this.buildDateCondition(dto, 'createdAt'),
      }),
      this.prisma.user.count({
        where: {
          createdAt: {
            gte: previousPeriodStart,
            lte: previousPeriodEnd,
          },
        },
      }),
    ]);

    const growth =
      previousCount > 0
        ? ((currentCount - previousCount) / previousCount) * 100
        : currentCount > 0
          ? 100
          : 0;

    return {
      percentage: Math.round(growth * 100) / 100,
      currentPeriod: currentCount,
      previousPeriod: previousCount,
      absoluteGrowth: currentCount - previousCount,
    };
  }

  private calculateActivityLevels(users: any[]) {
    const levels = {
      low: { min: 2, max: 5, count: 0 },
      medium: { min: 6, max: 15, count: 0 },
      high: { min: 16, max: Number.POSITIVE_INFINITY, count: 0 },
    };

    users.forEach((user) => {
      const bookingCount = user._count?.RentalRecord || 0;

      if (bookingCount >= levels.high.min) {
        levels.high.count++;
      } else if (bookingCount >= levels.medium.min) {
        levels.medium.count++;
      } else if (bookingCount >= levels.low.min) {
        levels.low.count++;
      }
    });

    return levels;
  }

  private formatUserDetails(users: any[]) {
    return users.map((user) => ({
      id: user.id,
      name: user.name,
      email: user.email,
      registrationDate: user.createdAt,
      isActivated: user.isActivated,
      totalBookings: user._count?.RentalRecord || 0,
      lastBooking:
        user.RentalRecord?.length > 0
          ? new Date(
              Math.max(
                ...user.RentalRecord.map((r: any) =>
                  new Date(r.date_of_rent).getTime(),
                ),
              ),
            )
          : null,
    }));
  }

  private getFavoriteCoworkings(
    rentalRecords: any[],
  ): { name: string; count: number }[] {
    const coworkingCount: Record<string, number> = {};

    rentalRecords.forEach((record) => {
      const name = record?.Coworking?.name;
      if (!name) return;
      coworkingCount[name] = (coworkingCount[name] || 0) + 1;
    });

    return Object.entries(coworkingCount)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 3);
  }

  private calculateTimeToFirstBooking(
    usersWithBookings: {
      createdAt: string | Date;
      RentalRecord?: { date_of_rent: string | Date }[];
    }[],
  ): { averageDays: number; distribution: Record<string, number> } {
    if (!usersWithBookings || usersWithBookings.length === 0) {
      return {
        averageDays: 0,
        distribution: {
          '0-1': 0,
          '1-3': 0,
          '3-7': 0,
          '7-14': 0,
          '14-30': 0,
          '30+': 0,
        },
      };
    }

    const times: number[] = [];
    const distribution: Record<string, number> = {
      '0-1': 0,
      '1-3': 0,
      '3-7': 0,
      '7-14': 0,
      '14-30': 0,
      '30+': 0,
    };

    for (const user of usersWithBookings) {
      const records = user.RentalRecord ?? [];
      if (records.length === 0) continue;

      const registrationDate = new Date(user.createdAt);
      const firstBookingDate = new Date(records[0].date_of_rent);

      if (
        isNaN(registrationDate.getTime()) ||
        isNaN(firstBookingDate.getTime())
      ) {
        continue;
      }

      const daysDiff =
        (firstBookingDate.getTime() - registrationDate.getTime()) /
        (1000 * 60 * 60 * 24);

      const days = Number(daysDiff);
      if (Number.isFinite(days)) {
        times.push(days);

        if (days <= 1) distribution['0-1']++;
        else if (days <= 3) distribution['1-3']++;
        else if (days <= 7) distribution['3-7']++;
        else if (days <= 14) distribution['7-14']++;
        else if (days <= 30) distribution['14-30']++;
        else distribution['30+']++;
      }
    }

    const averageDays =
      times.length > 0
        ? times.reduce((sum, days) => sum + days, 0) / times.length
        : 0;

    return {
      averageDays: Math.round(averageDays * 100) / 100,
      distribution,
    };
  }

  private async calculateActivatedUserConversion(
    registeredUsers: any[],
    usersWithBookings: any[],
  ): Promise<any> {
    const activatedUsers = registeredUsers.filter((user) => user.isActivated);
    const activatedWithBookings = usersWithBookings.filter((user) =>
      registeredUsers.find((ru) => ru.id === user.id && ru.isActivated),
    );

    const conversionRate =
      activatedUsers.length > 0
        ? (activatedWithBookings.length / activatedUsers.length) * 100
        : 0;

    return {
      totalActivated: activatedUsers.length,
      activatedConverted: activatedWithBookings.length,
      conversionRate: Math.round(conversionRate * 100) / 100,
    };
  }

  private calculateTimeOccupancy(
    rentals: { time_start: Date | string; time_end: Date | string }[],
    dto: TimeOccupancyDto,
  ) {
    const byHour = dto.byHour !== false;
    const asPercentage = dto.asPercentage !== false;
    const interval = byHour ? 60 : 30;

    const timeSlots = new Map<string, number>();

    for (let hour = 0; hour < 24; hour++) {
      const h = hour.toString().padStart(2, '0');
      if (byHour) {
        timeSlots.set(`${h}:00`, 0);
      } else {
        timeSlots.set(`${h}:00`, 0);
        timeSlots.set(`${h}:30`, 0);
      }
    }

    for (const rental of rentals) {
      const start = new Date(rental.time_start);
      const end = new Date(rental.time_end);
      if (!isFinite(start.getTime()) || !isFinite(end.getTime())) continue;

      const current = new Date(start);

      while (current < end) {
        const slotKey = this.getTimeSlotKey(current, byHour);
        const prev = timeSlots.get(slotKey) ?? 0;
        timeSlots.set(slotKey, prev + 1);

        current.setMinutes(current.getMinutes() + interval);
      }
    }

    const slotsArray = Array.from(timeSlots.entries())
      .map(([timeSlot, count]) => ({ timeSlot, count }))
      .sort((a, b) => a.timeSlot.localeCompare(b.timeSlot));

    if (asPercentage && rentals.length > 0) {
      const maxCount = Math.max(0, ...slotsArray.map((s) => s.count));
      return slotsArray.map((s) => ({
        timeSlot: s.timeSlot,
        count: s.count,
        percentage: maxCount > 0 ? Math.round((s.count / maxCount) * 100) : 0,
      }));
    }

    return slotsArray;
  }

  private getTimeSlotKey(date: Date, byHour: boolean): string {
    if (byHour) {
      return `${date.getHours().toString().padStart(2, '0')}:00`;
    } else {
      const hours = date.getHours();
      const minutes = date.getMinutes() < 30 ? '00' : '30';
      return `${hours.toString().padStart(2, '0')}:${minutes}`;
    }
  }

  private buildDateCondition(dto: PeriodDto, dateField = 'createdAt') {
    const condition: any = {};

    if (dto.startDate) {
      if (dateField.includes('.')) {
        const [parent, field] = dateField.split('.');
        condition[parent] = {
          ...condition[parent],
          [field]: {
            ...condition[parent]?.[field],
            gte: new Date(dto.startDate),
          },
        };
      } else {
        condition[dateField] = {
          ...condition[dateField],
          gte: new Date(dto.startDate),
        };
      }
    }

    if (dto.endDate) {
      if (dateField.includes('.')) {
        const [parent, field] = dateField.split('.');
        condition[parent] = {
          ...condition[parent],
          [field]: {
            ...condition[parent]?.[field],
            lte: new Date(dto.endDate),
          },
        };
      } else {
        condition[dateField] = {
          ...condition[dateField],
          lte: new Date(dto.endDate),
        };
      }
    }

    return Object.keys(condition).length > 0 ? condition : {};
  }

  private groupRatingsByPeriod(feedbacks: any[], period = 'month') {
    const groups: Record<
      string,
      {
        period: string;
        total: number;
        sum: number;
        average: number;
        ratings: number[];
      }
    > = {};

    feedbacks.forEach((feedback) => {
      const date = new Date(feedback.dateOfFeedback);
      let key: string;

      if (period === 'day') {
        key = date.toISOString().split('T')[0];
      } else if (period === 'week') {
        key = this.getWeekNumber(date);
      } else if (period === 'quarter') {
        const quarter = Math.ceil((date.getMonth() + 1) / 3);
        key = `${date.getFullYear()}-Q${quarter}`;
      } else {
        key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      }

      if (!groups[key]) {
        groups[key] = {
          period: key,
          total: 0,
          sum: 0,
          average: 0,
          ratings: [],
        };
      }

      groups[key].total++;
      groups[key].sum += feedback.rating;
      groups[key].ratings.push(feedback.rating);
      groups[key].average = groups[key].sum / groups[key].total;
    });

    return Object.values(groups)
      .map((group) => ({
        period: group.period,
        average: Math.round(group.average * 100) / 100,
        total: group.total,
      }))
      .sort((a, b) => a.period.localeCompare(b.period));
  }

  private analyzeFeedbackText(feedbacks: any[], dto: TextAnalyticsDto) {
    const allText = feedbacks
      .map((f) => f.feedbackText || '')
      .join(' ')
      .toLowerCase();

    const words = allText
      .replace(/[^\w\sа-яё]/gi, ' ')
      .split(/\s+/)
      .filter((word) => {
        if (word.length < (dto.minWordLength || 3)) return false;

        if (
          dto.excludeStopWords &&
          (russianStopWords.has(word) || englishStopWords.has(word))
        ) {
          return false;
        }

        return !/^\d+$/.test(word);
      });

    const wordFrequency: Record<string, number> = {};
    words.forEach((word) => {
      wordFrequency[word] = (wordFrequency[word] || 0) + 1;
    });

    const sortedWords = Object.entries(wordFrequency)
      .sort((a, b) => b[1] - a[1])
      .slice(0, dto.topWords || 20)
      .map(([word, count]) => ({ word, count }));

    const ratingAnalysis = this.analyzeByRating(feedbacks);

    return {
      totalFeedbacks: feedbacks.length,
      totalWords: words.length,
      uniqueWords: Object.keys(wordFrequency).length,
      topWords: sortedWords,
      ratingAnalysis,
      averageWordsPerFeedback:
        feedbacks.length > 0 ? Math.round(words.length / feedbacks.length) : 0,
    };
  }

  private analyzeByRating(feedbacks: any[]) {
    const byRating: Record<
      number,
      {
        rating: number;
        count: number;
        totalLength: number;
        averageLength: number;
        sampleTexts: string[];
      }
    > = {};

    feedbacks.forEach((feedback) => {
      const rating = feedback.rating;
      if (!byRating[rating]) {
        byRating[rating] = {
          rating,
          count: 0,
          totalLength: 0,
          averageLength: 0,
          sampleTexts: [],
        };
      }

      byRating[rating].count++;
      byRating[rating].totalLength += (feedback.feedbackText || '').length;

      if (byRating[rating].sampleTexts.length < 3 && feedback.feedbackText) {
        byRating[rating].sampleTexts.push(
          feedback.feedbackText.substring(0, 100) + '...',
        );
      }
    });

    Object.values(byRating).forEach((data) => {
      data.averageLength =
        data.count > 0 ? Math.round(data.totalLength / data.count) : 0;
    });

    return Object.values(byRating).sort((a, b) => b.rating - a.rating);
  }

  async exportRawData(dto: RawDataExportDto): Promise<string> {
    const rentalsData = await this.getRawRentalsData(dto);
    const paymentsData = await this.getRawPaymentsData(dto);

    const paymentsByRental = paymentsData.reduce(
      (acc, p) => {
        const key = p.rentalRecordId;
        if (!acc[key]) acc[key] = [];
        acc[key].push(p);
        return acc;
      },
      {} as Record<number, any[]>,
    );

    const combinedData = rentalsData.flatMap((rental) => {
      const rentalPayments = paymentsByRental[rental.id] || [];
      if (rentalPayments.length === 0) {
        return [
          {
            rentalId: rental.id,
            userId: rental.userId,
            userEmail: rental.User?.email || '',
            coworkingId: rental.coworkingId,
            coworkingName: rental.Coworking?.name || '',
            dateOfRent: rental.date_of_rent,
            timeStart: rental.time_start,
            timeEnd: rental.time_end,
            rentalCreatedAt: rental.createdAt,
            rentalStatus: rental.status,
          },
        ];
      }
      return rentalPayments.map((payment) => ({
        rentalId: rental.id,
        userId: rental.userId,
        userEmail: rental.User?.email || '',
        coworkingId: rental.coworkingId,
        coworkingName: rental.Coworking?.name || '',
        dateOfRent: rental.date_of_rent,
        timeStart: rental.time_start,
        timeEnd: rental.time_end,
        rentalCreatedAt: rental.createdAt,
        rentalStatus: rental.status,

        paymentId: payment.id,
        paymentExternalId: payment.paymentId,
        paymentStatus: payment.paymentStatus,
        paymentAmount: payment.amount,
        paymentReceiptId: payment.receiptId || '',
        paymentCreatedAt: payment.createdAt,
      }));
    });

    return this.convertToCSV(combinedData);
  }

  async exportRentalsData(dto: RawDataExportDto): Promise<string> {
    const rentalsData = await this.getRawRentalsData(dto);

    const formattedData = rentalsData.map((rental) => ({
      id: rental.id,
      userId: rental.userId,
      userEmail: rental.User?.email || '',
      userName: rental.User?.name || '',
      coworkingId: rental.coworkingId,
      coworkingName: rental.Coworking?.name || '',
      dateOfRent: rental.date_of_rent,
      timeStart: rental.time_start,
      timeEnd: rental.time_end,
      rentalDuration: `${Math.round(((new Date(rental.time_end).getTime() - new Date(rental.time_start).getTime()) / (1000 * 60 * 60)) * 10) / 10} ч`,
      createdAt: rental.createdAt,
      status: rental.status,
      totalPrice: rental.Coworking?.price
        ? Math.round(
            ((new Date(rental.time_end).getTime() -
              new Date(rental.time_start).getTime()) /
              (1000 * 60 * 60)) *
              rental.Coworking.price *
              10,
          ) / 10
        : 0,
    }));

    return this.convertToCSV(formattedData);
  }

  async exportPaymentsData(dto: RawDataExportDto): Promise<string> {
    const paymentsData = await this.getRawPaymentsData(dto);

    const formattedData = paymentsData.map((payment) => ({
      id: payment.id,
      rentalRecordId: payment.rentalRecordId,
      paymentId: payment.paymentId,
      paymentStatus: payment.paymentStatus,
      amount: payment.amount,
      receiptId: payment.receiptId || '',
      qrCodeData: payment.qrCodeData ? 'Да' : 'Нет',
      accessCode: payment.accessCode || '',
      createdAt: payment.createdAt,
      userId: payment.RentalRecord?.userId || '',
      coworkingId: payment.RentalRecord?.coworkingId || '',
      coworkingName: payment.RentalRecord?.Coworking?.name || '',
      rentalDate: payment.RentalRecord?.date_of_rent || '',
      rentalTimeStart: payment.RentalRecord?.time_start || '',
      rentalTimeEnd: payment.RentalRecord?.time_end || '',
    }));

    return this.convertToCSV(formattedData);
  }

  private async getRawRentalsData(dto: RawDataExportDto): Promise<any[]> {
    const whereCondition = this.buildDateCondition(dto, 'date_of_rent');

    if (dto.userId) {
      whereCondition.userId = dto.userId;
    }

    if (dto.coworkingId) {
      whereCondition.coworkingId = dto.coworkingId;
    }

    if (dto.completedOnly) {
      whereCondition.status = 'completed';
    }

    return this.prisma.rentalRecord.findMany({
      where: whereCondition,
      include: {
        User: {
          select: {
            id: true,
            email: true,
            name: true,
          },
        },
        Coworking: {
          select: {
            id: true,
            name: true,
            price: true,
          },
        },
      },
      orderBy: {
        date_of_rent: 'desc',
      },
    });
  }

  private async getRawPaymentsData(dto: RawDataExportDto): Promise<any[]> {
    const whereCondition = this.buildDateCondition(dto, 'createdAt');

    const payments = await this.prisma.payment.findMany({
      where: whereCondition,
      include: {
        RentalRecord: {
          include: {
            Coworking: {
              select: {
                name: true,
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    let filteredPayments = payments;

    if (dto.userId) {
      filteredPayments = filteredPayments.filter(
        (p) => p.RentalRecord?.userId === dto.userId,
      );
    }

    if (dto.coworkingId) {
      filteredPayments = filteredPayments.filter(
        (p) => p.RentalRecord?.coworkingId === dto.coworkingId,
      );
    }

    if (dto.completedOnly) {
      filteredPayments = filteredPayments.filter(
        (p) => p.paymentStatus === 'succeeded',
      );
    }

    return filteredPayments;
  }

  private convertToCSV(data: any[]): string {
    if (data.length === 0) {
      return '';
    }

    const headers = Object.keys(data[0]);

    const csvRows = [
      headers.join(','),
      ...data.map((row) =>
        headers
          .map((header) => {
            const value = row[header];

            if (value === null || value === undefined) {
              return '';
            }

            const stringValue = String(value);

            if (
              stringValue.includes(',') ||
              stringValue.includes('"') ||
              stringValue.includes('\n')
            ) {
              return `"${stringValue.replace(/"/g, '""')}"`;
            }

            return stringValue;
          })
          .join(','),
      ),
    ];

    const BOM = '\uFEFF';
    return BOM + csvRows.join('\n');
  }
}
