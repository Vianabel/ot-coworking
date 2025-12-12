import { Injectable } from '@nestjs/common';
import { StatisticsRepository } from './statistics.repository';
import {
  PeriodDto,
  CoworkingStatsDto,
  CoworkingOccupancyDto,
  PeakHoursDto,
  UserStatsDto,
  UserConversionDto,
  TimeOccupancyDto,
  CoworkingRatingDto,
  FeedbackStatsDto,
  TextAnalyticsDto,
  RawDataExportDto,
} from '../dto/statistics.dto';

const STATUS_LABELS: Record<string, string> = {
  completed: 'Завершено',
  pending_payment: 'Ожидание оплаты',
  cancelled: 'Ошибка оплаты',
  refunded: 'Отменено',
  active: 'Активно',
};

const DAY_NAMES: Record<string, string> = {
  Sunday: 'Воскресенье',
  Monday: 'Понедельник',
  Tuesday: 'Вторник',
  Wednesday: 'Среда',
  Thursday: 'Четверг',
  Friday: 'Пятница',
  Saturday: 'Суббота',
};

@Injectable()
export class StatisticsService {
  constructor(private readonly statisticsRepository: StatisticsRepository) {}

  async getRevenueOverview(dto: PeriodDto) {
    const result = await this.statisticsRepository.getRevenueOverview(dto);
    return {
      totalRevenue: result._sum.amount || 0,
      period: dto,
    };
  }

  async getRevenueTrend(dto: PeriodDto) {
    const data = await this.statisticsRepository.getRevenueTrend(dto);
    return data.map((item: any) => ({
      period: item.period,
      revenue: item.revenue || 0,
      count: item.count || 0,
    }));
  }

  async getAverageTicket(dto: PeriodDto) {
    return this.statisticsRepository.getAverageTicket(dto);
  }

  async getProfitableDays(dto: PeriodDto) {
    const days = await this.statisticsRepository.getProfitableDays(dto);
    return days
      .map((item: any) => ({
        dayOfWeek: item.dayOfWeek ?? this.getDayIndex(item.day),
        dayName: DAY_NAMES[item.day] || item.day,
        revenue: item.revenue || 0,
      }))
      .sort((a: any, b: any) => b.revenue - a.revenue);
  }

  async getTopCoworkingsByRevenue(dto: CoworkingStatsDto) {
    const coworkings =
      await this.statisticsRepository.getTopCoworkingsByRevenue(dto);

    return coworkings
      .map((coworking: any) => {
        const payments = (coworking.RentalRecords ?? [])
          .flatMap((r: any) => r.Payment ?? [])
          .filter(
            (p: any): p is { amount: number } =>
              p != null && typeof p.amount === 'number',
          );

        const totalRevenue = payments.reduce(
          (acc: number, p: any) => acc + p.amount,
          0,
        );

        return {
          id: coworking.id,
          name: coworking.name,
          totalRevenue,
          bookingCount: coworking._count?.RentalRecords ?? 0,
          image: coworking.Pictures?.[0]?.linkToPicture ?? null,
          city: coworking.Location?.city ?? null,
        };
      })
      .sort((a: any, b: any) => b.totalRevenue - a.totalRevenue);
  }

  async getMonthlyRevenue() {
    const data = await this.statisticsRepository.getMonthlyRevenue();
    return data.map((item: any) => ({
      month: item.month,
      period: item.month,
      revenue: item.revenue || 0,
    }));
  }

  async getBookingStatusStats(dto: PeriodDto) {
    const data = await this.statisticsRepository.getBookingStatusStats(dto);
    return data.map((item: any) => ({
      status: item.status,
      statusName: STATUS_LABELS[item.status] || item.status,
      count: item.count,
      percentage: item.percentage || 0,
    }));
  }

  async getBookingConversion(dto: PeriodDto) {
    return this.statisticsRepository.getBookingConversion(dto);
  }

  async getFinancialSummary(dto: PeriodDto) {
    const [revenue, averageTicket, statusStats, conversion] = await Promise.all(
      [
        this.getRevenueOverview(dto),
        this.getAverageTicket(dto),
        this.getBookingStatusStats(dto),
        this.getBookingConversion(dto),
      ],
    );

    return {
      revenue,
      averageTicket,
      bookingStatus: statusStats,
      conversion,
    };
  }

  async getRentalCount(dto: PeriodDto) {
    return this.statisticsRepository.getRentalCount(dto);
  }

  async getCoworkingOccupancy(dto: CoworkingOccupancyDto) {
    return this.statisticsRepository.getCoworkingOccupancy(dto);
  }

  async getPeakHours(dto: PeakHoursDto) {
    const peakHours = await this.statisticsRepository.getPeakHours(dto);
    return peakHours.slice(0, 10);
  }

  async getAverageRentalDuration(dto: PeriodDto) {
    return this.statisticsRepository.getAverageRentalDuration(dto);
  }

  async getRentalStatusBreakdown(dto: PeriodDto) {
    const data = await this.statisticsRepository.getRentalStatusBreakdown(dto);
    return {
      total: data.total,
      breakdown: data.breakdown.map((item: any) => ({
        status: item.status,
        statusName: STATUS_LABELS[item.status] || item.status,
        count: item.count,
        percentage: item.percentage,
      })),
    };
  }

  async getRentalSeasonality(dto: PeriodDto) {
    return this.statisticsRepository.getRentalSeasonality(dto);
  }

  async getRentalSummary(dto: PeriodDto) {
    const [rentalCount, averageDuration, statusBreakdown, seasonality] =
      await Promise.all([
        this.getRentalCount(dto),
        this.getAverageRentalDuration(dto),
        this.getRentalStatusBreakdown(dto),
        this.getRentalSeasonality(dto),
      ]);

    return {
      overview: rentalCount,
      duration: averageDuration,
      status: statusBreakdown,
      seasonality,
    };
  }

  async getNewUsers(dto: UserStatsDto) {
    return this.statisticsRepository.getNewUsers(dto);
  }

  async getActiveUsers(dto: UserStatsDto) {
    return this.statisticsRepository.getActiveUsers(dto);
  }

  async getTopUsersByBookings(dto: UserStatsDto) {
    const topUsers = await this.statisticsRepository.getTopUsersByBookings(dto);
    return topUsers.map((user: any, index: number) => ({
      rank: index + 1,
      id: user.id,
      name: user.name || 'Неизвестный пользователь',
      email: user.email || 'Нет email',
      totalBookings: user.totalBookings || 0,
      totalSpent: user.totalSpent || 0,
      firstBooking: user.firstBooking,
      lastBooking: user.lastBooking,
      favoriteCoworkings: user.favoriteCoworkings || [],
    }));
  }

  async getUserConversion(dto: UserConversionDto) {
    return this.statisticsRepository.getUserConversion(dto);
  }

  async getUserSummary(dto: UserStatsDto) {
    const [newUsers, activeUsers, topUsers, conversion] = await Promise.all([
      this.getNewUsers(dto),
      this.getActiveUsers(dto),
      this.getTopUsersByBookings(dto),
      this.getUserConversion(dto),
    ]);

    return {
      acquisition: newUsers,
      engagement: activeUsers,
      topUsers: topUsers.slice(0, 5),
      conversion,
    };
  }

  async getCoworkingsByBookings(dto: CoworkingStatsDto) {
    const coworkings =
      await this.statisticsRepository.getCoworkingsByBookings(dto);
    return coworkings.map((coworking: any, index: number) => ({
      rank: index + 1,
      ...coworking,
    }));
  }

  async getCoworkingsByRevenue(dto: CoworkingStatsDto) {
    const coworkings =
      await this.statisticsRepository.getCoworkingsByRevenue(dto);
    return coworkings.map((coworking: any, index: number) => ({
      rank: index + 1,
      ...coworking,
    }));
  }

  async getCoworkingsByRating(dto: CoworkingRatingDto) {
    const coworkings =
      await this.statisticsRepository.getCoworkingsByRating(dto);
    return coworkings.map((coworking: any, index: number) => ({
      rank: index + 1,
      ...coworking,
    }));
  }

  async getCoworkingsByFavorites(dto: CoworkingStatsDto) {
    const coworkings =
      await this.statisticsRepository.getCoworkingsByFavorites(dto);
    return coworkings.map((coworking: any, index: number) => ({
      rank: index + 1,
      ...coworking,
    }));
  }

  async getTimeOccupancy(dto: TimeOccupancyDto) {
    return this.statisticsRepository.getTimeOccupancy(dto);
  }

  async getCoworkingsSummary(dto: PeriodDto) {
    return this.statisticsRepository.getCoworkingsSummary(dto);
  }

  async getCoworkingDetailedStats(coworkingId: number, dto: PeriodDto) {
    const [
      bookingsStats,
      revenueStats,
      ratingStats,
      favoritesStats,
      timeOccupancy,
      occupancyStats,
    ] = await Promise.all([
      this.getCoworkingsByBookings({ ...dto, coworkingId, limit: 1 }),
      this.getCoworkingsByRevenue({ ...dto, coworkingId, limit: 1 }),
      this.getCoworkingsByRating({
        ...dto,
        coworkingId,
        limit: 1,
        minReviews: 0,
      }),
      this.getCoworkingsByFavorites({ ...dto, coworkingId, limit: 1 }),
      this.getTimeOccupancy({ ...dto, coworkingId, asPercentage: false }),
      this.statisticsRepository.getCoworkingOccupancy({
        ...dto,
        coworkingId,
        detailed: true,
      }),
    ]);

    return {
      basicInfo: bookingsStats[0] || revenueStats[0] || favoritesStats[0],
      bookings: bookingsStats[0] || { totalBookings: 0 },
      revenue: revenueStats[0] || { totalRevenue: 0 },
      ratings: ratingStats[0] || { avgRating: 0, ratingCount: 0 },
      favorites: favoritesStats[0] || { favoritesCount: 0 },
      timeOccupancy,
      occupancy: occupancyStats[0] || { occupancyRate: 0 },
    };
  }

  async getAverageRating(dto: FeedbackStatsDto) {
    return this.statisticsRepository.getAverageRating(dto);
  }

  async getRatingTrend(dto: FeedbackStatsDto) {
    const data = await this.statisticsRepository.getRatingTrend(dto);
    return data.map((item: any) => ({
      period: item.period,
      average: item.average,
      total: item.total,
      count: item.total,
    }));
  }

  async getRatingDistribution(dto: FeedbackStatsDto) {
    return this.statisticsRepository.getRatingDistribution(dto);
  }

  async getReviewsByCoworking(dto: FeedbackStatsDto) {
    const reviews = await this.statisticsRepository.getReviewsByCoworking(dto);
    return reviews.map((review: any, index: number) => ({
      rank: index + 1,
      ...review,
    }));
  }

  async getTextAnalytics(dto: TextAnalyticsDto) {
    return this.statisticsRepository.getTextAnalytics(dto);
  }

  async getFeedbackSummary(dto: FeedbackStatsDto) {
    return this.statisticsRepository.getFeedbackSummary(dto);
  }

  async getCoworkingFeedbackAnalysis(coworkingId: number, dto: PeriodDto) {
    const [averageRating, ratingTrend, distribution, textAnalytics] =
      await Promise.all([
        this.getAverageRating({ ...dto, coworkingId }),
        this.getRatingTrend({ ...dto, coworkingId }),
        this.getRatingDistribution({ ...dto, coworkingId }),
        this.getTextAnalytics({ ...dto, coworkingId, topWords: 15 }),
      ]);

    return {
      overview: averageRating,
      trend: ratingTrend,
      distribution,
      textAnalysis: textAnalytics,
    };
  }

  private getDayIndex(dayName: string): number {
    const days: Record<string, number> = {
      Sunday: 0,
      Monday: 1,
      Tuesday: 2,
      Wednesday: 3,
      Thursday: 4,
      Friday: 5,
      Saturday: 6,
    };
    return days[dayName] ?? 0;
  }

  async exportRawData(dto: RawDataExportDto): Promise<string> {
    return this.statisticsRepository.exportRawData(dto);
  }

  async exportRentalsData(dto: RawDataExportDto): Promise<string> {
    return this.statisticsRepository.exportRentalsData(dto);
  }

  async exportPaymentsData(dto: RawDataExportDto): Promise<string> {
    return this.statisticsRepository.exportPaymentsData(dto);
  }
}
