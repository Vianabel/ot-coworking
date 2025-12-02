import {
  BadRequestException,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Query,
  Res,
} from '@nestjs/common';
import { StatisticsService } from './statistics.service';
import {
  PeriodDto,
  CoworkingStatsDto,
  CoworkingOccupancyDto,
  PeakHoursDto,
  UserStatsDto,
  UserConversionDto,
  TimeOccupancyDto,
  CoworkingRatingDto,
  TextAnalyticsDto,
  FeedbackStatsDto,
  RawDataExportDto,
} from '../dto/statistics.dto';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';

@ApiTags('Statistics')
@Controller('statistics')
export class StatisticsController {
  constructor(private readonly statisticsService: StatisticsService) {}

  @Get('revenue/overview')
  @ApiOperation({ summary: 'Общая выручка за период' })
  @ApiResponse({ status: 200, description: 'Успешное получение выручки' })
  async getRevenueOverview(@Query() dto: PeriodDto) {
    return this.statisticsService.getRevenueOverview(dto);
  }

  @Get('revenue/trend')
  @ApiOperation({ summary: 'Динамика выручки по периодам' })
  @ApiResponse({
    status: 200,
    description: 'Успешное получение тренда выручки',
  })
  async getRevenueTrend(@Query() dto: PeriodDto) {
    return this.statisticsService.getRevenueTrend(dto);
  }

  @Get('revenue/average-ticket')
  @ApiOperation({ summary: 'Средний чек за период' })
  @ApiResponse({ status: 200, description: 'Успешное получение среднего чека' })
  async getAverageTicket(@Query() dto: PeriodDto) {
    return this.statisticsService.getAverageTicket(dto);
  }

  @Get('revenue/profitable-days')
  @ApiOperation({ summary: 'Самые прибыльные дни' })
  @ApiResponse({
    status: 200,
    description: 'Успешное получение прибыльных дней',
  })
  async getProfitableDays(@Query() dto: PeriodDto) {
    return this.statisticsService.getProfitableDays(dto);
  }

  @Get('revenue/top-coworkings')
  @ApiOperation({ summary: 'Топ коворкингов по выручке' })
  @ApiResponse({
    status: 200,
    description: 'Успешное получение топа коворкингов',
  })
  async getTopCoworkingsByRevenue(@Query() dto: CoworkingStatsDto) {
    return this.statisticsService.getTopCoworkingsByRevenue(dto);
  }

  @Get('revenue/monthly')
  @ApiOperation({ summary: 'Выручка по месяцам' })
  @ApiResponse({
    status: 200,
    description: 'Успешное получение месячной выручки',
  })
  async getMonthlyRevenue() {
    return this.statisticsService.getMonthlyRevenue();
  }

  @Get('bookings/status-ratio')
  @ApiOperation({ summary: 'Статистика статусов бронирований' })
  @ApiResponse({
    status: 200,
    description: 'Успешное получение статистики статусов',
  })
  async getBookingStatusStats(@Query() dto: PeriodDto) {
    return this.statisticsService.getBookingStatusStats(dto);
  }

  @Get('bookings/conversion')
  @ApiOperation({ summary: 'Коэффициент конверсии бронирований' })
  @ApiResponse({ status: 200, description: 'Успешное получение конверсии' })
  async getBookingConversion(@Query() dto: PeriodDto) {
    return this.statisticsService.getBookingConversion(dto);
  }

  @Get('financial/summary')
  @ApiOperation({ summary: 'Сводная финансовая статистика' })
  @ApiResponse({
    status: 200,
    description: 'Успешное получение сводной статистики',
  })
  async getFinancialSummary(@Query() dto: PeriodDto) {
    return this.statisticsService.getFinancialSummary(dto);
  }

  @Get('rentals/total')
  @ApiOperation({ summary: 'Общее количество бронирований за период' })
  @ApiResponse({
    status: 200,
    description: 'Успешное получение количества бронирований',
  })
  async getRentalCount(@Query() dto: PeriodDto) {
    return this.statisticsService.getRentalCount(dto);
  }

  @Get('rentals/occupancy')
  @ApiOperation({ summary: 'Загрузка коворкингов (% от общего времени)' })
  @ApiResponse({
    status: 200,
    description: 'Успешное получение загрузки коворкингов',
  })
  async getCoworkingOccupancy(@Query() dto: CoworkingOccupancyDto) {
    return this.statisticsService.getCoworkingOccupancy(dto);
  }

  @Get('rentals/peak-hours')
  @ApiOperation({ summary: 'Пиковые часы бронирований' })
  @ApiResponse({ status: 200, description: 'Успешное получение пиковых часов' })
  async getPeakHours(@Query() dto: PeakHoursDto) {
    return this.statisticsService.getPeakHours(dto);
  }

  @Get('rentals/average-duration')
  @ApiOperation({ summary: 'Средняя продолжительность аренды' })
  @ApiResponse({
    status: 200,
    description: 'Успешное получение средней продолжительности',
  })
  async getAverageRentalDuration(@Query() dto: PeriodDto) {
    return this.statisticsService.getAverageRentalDuration(dto);
  }

  @Get('rentals/status-breakdown')
  @ApiOperation({ summary: 'Распределение статусов бронирований' })
  @ApiResponse({
    status: 200,
    description: 'Успешное получение распределения статусов',
  })
  async getRentalStatusBreakdown(@Query() dto: PeriodDto) {
    return this.statisticsService.getRentalStatusBreakdown(dto);
  }

  @Get('rentals/seasonality')
  @ApiOperation({ summary: 'Сезонность бронирований' })
  @ApiResponse({ status: 200, description: 'Успешное получение сезонности' })
  async getRentalSeasonality(@Query() dto: PeriodDto) {
    return this.statisticsService.getRentalSeasonality(dto);
  }

  @Get('rentals/summary')
  @ApiOperation({ summary: 'Сводная статистика по арендам' })
  @ApiResponse({
    status: 200,
    description: 'Успешное получение сводной статистики',
  })
  async getRentalSummary(@Query() dto: PeriodDto) {
    return this.statisticsService.getRentalSummary(dto);
  }

  @Get('users/new')
  @ApiOperation({ summary: 'Новые пользователи за период' })
  @ApiResponse({
    status: 200,
    description: 'Успешное получение статистики новых пользователей',
  })
  async getNewUsers(@Query() dto: UserStatsDto) {
    return this.statisticsService.getNewUsers(dto);
  }

  @Get('users/active')
  @ApiOperation({
    summary: 'Активные пользователи (с минимальным количеством бронирований)',
  })
  @ApiResponse({
    status: 200,
    description: 'Успешное получение активных пользователей',
  })
  async getActiveUsers(@Query() dto: UserStatsDto) {
    return this.statisticsService.getActiveUsers(dto);
  }

  @Get('users/top')
  @ApiOperation({ summary: 'Топ пользователей по количеству бронирований' })
  @ApiResponse({
    status: 200,
    description: 'Успешное получение топа пользователей',
  })
  async getTopUsersByBookings(@Query() dto: UserStatsDto) {
    return this.statisticsService.getTopUsersByBookings(dto);
  }

  @Get('users/conversion')
  @ApiOperation({ summary: 'Конверсия из регистрации в первую аренду' })
  @ApiResponse({
    status: 200,
    description: 'Успешное получение конверсии пользователей',
  })
  async getUserConversion(@Query() dto: UserConversionDto) {
    return this.statisticsService.getUserConversion(dto);
  }

  @Get('users/summary')
  @ApiOperation({ summary: 'Сводная статистика по пользователям' })
  @ApiResponse({
    status: 200,
    description: 'Успешное получение сводной статистики пользователей',
  })
  async getUserSummary(@Query() dto: UserStatsDto) {
    return this.statisticsService.getUserSummary(dto);
  }

  @Get('coworkings/by-bookings')
  @ApiOperation({ summary: 'Рейтинг коворкингов по количеству бронирований' })
  @ApiResponse({
    status: 200,
    description: 'Успешное получение рейтинга по бронированиям',
  })
  async getCoworkingsByBookings(@Query() dto: CoworkingStatsDto) {
    return this.statisticsService.getCoworkingsByBookings(dto);
  }

  @Get('coworkings/by-revenue')
  @ApiOperation({ summary: 'Рейтинг коворкингов по выручке' })
  @ApiResponse({
    status: 200,
    description: 'Успешное получение рейтинга по выручке',
  })
  async getCoworkingsByRevenue(@Query() dto: CoworkingStatsDto) {
    return this.statisticsService.getCoworkingsByRevenue(dto);
  }

  @Get('coworkings/by-rating')
  @ApiOperation({ summary: 'Рейтинг коворкингов по отзывам' })
  @ApiResponse({
    status: 200,
    description: 'Успешное получение рейтинга по отзывам',
  })
  async getCoworkingsByRating(@Query() dto: CoworkingRatingDto) {
    return this.statisticsService.getCoworkingsByRating(dto);
  }

  @Get('coworkings/by-favorites')
  @ApiOperation({ summary: 'Рейтинг коворкингов по избранным' })
  @ApiResponse({
    status: 200,
    description: 'Успешное получение рейтинга по избранным',
  })
  async getCoworkingsByFavorites(@Query() dto: CoworkingStatsDto) {
    return this.statisticsService.getCoworkingsByFavorites(dto);
  }

  @Get('coworkings/time-occupancy')
  @ApiOperation({ summary: 'Заполняемость по времени суток' })
  @ApiResponse({
    status: 200,
    description: 'Успешное получение заполняемости по времени',
  })
  async getTimeOccupancy(@Query() dto: TimeOccupancyDto) {
    return this.statisticsService.getTimeOccupancy(dto);
  }

  @Get('coworkings/summary')
  @ApiOperation({ summary: 'Сводная статистика по коворкингам' })
  @ApiResponse({
    status: 200,
    description: 'Успешное получение сводной статистики',
  })
  async getCoworkingsSummary(@Query() dto: PeriodDto) {
    return this.statisticsService.getCoworkingsSummary(dto);
  }

  @Get('coworkings/:id/detailed')
  @ApiOperation({ summary: 'Детальная статистика по конкретному коворкингу' })
  @ApiResponse({
    status: 200,
    description: 'Успешное получение детальной статистики',
  })
  async getCoworkingDetailedStats(
    @Param('id', ParseIntPipe) id: number,
    @Query() dto: PeriodDto,
  ) {
    return this.statisticsService.getCoworkingDetailedStats(id, dto);
  }

  @Get('feedbacks/average-rating')
  @ApiOperation({ summary: 'Средний рейтинг за период' })
  @ApiResponse({
    status: 200,
    description: 'Успешное получение среднего рейтинга',
  })
  async getAverageRating(@Query() dto: FeedbackStatsDto) {
    return this.statisticsService.getAverageRating(dto);
  }

  @Get('feedbacks/rating-trend')
  @ApiOperation({ summary: 'Динамика оценок по времени' })
  @ApiResponse({
    status: 200,
    description: 'Успешное получение динамики оценок',
  })
  async getRatingTrend(@Query() dto: FeedbackStatsDto) {
    return this.statisticsService.getRatingTrend(dto);
  }

  @Get('feedbacks/rating-distribution')
  @ApiOperation({ summary: 'Распределение оценок' })
  @ApiResponse({
    status: 200,
    description: 'Успешное получение распределения оценок',
  })
  async getRatingDistribution(@Query() dto: FeedbackStatsDto) {
    return this.statisticsService.getRatingDistribution(dto);
  }

  @Get('feedbacks/by-coworking')
  @ApiOperation({ summary: 'Количество отзывов по коворкингам' })
  @ApiResponse({
    status: 200,
    description: 'Успешное получение отзывов по коворкингам',
  })
  async getReviewsByCoworking(@Query() dto: FeedbackStatsDto) {
    return this.statisticsService.getReviewsByCoworking(dto);
  }

  @Get('feedbacks/text-analytics')
  @ApiOperation({ summary: 'Текстовая аналитика отзывов' })
  @ApiResponse({
    status: 200,
    description: 'Успешное получение текстовой аналитики',
  })
  async getTextAnalytics(@Query() dto: TextAnalyticsDto) {
    return this.statisticsService.getTextAnalytics(dto);
  }

  @Get('feedbacks/summary')
  @ApiOperation({ summary: 'Сводная статистика по отзывам' })
  @ApiResponse({
    status: 200,
    description: 'Успешное получение сводной статистики отзывов',
  })
  async getFeedbackSummary(@Query() dto: FeedbackStatsDto) {
    return this.statisticsService.getFeedbackSummary(dto);
  }

  @Get('feedbacks/coworking/:id/analysis')
  @ApiOperation({ summary: 'Анализ отзывов для конкретного коворкинга' })
  @ApiResponse({
    status: 200,
    description: 'Успешное получение анализа отзывов',
  })
  async getCoworkingFeedbackAnalysis(
    @Param('id', ParseIntPipe) id: number,
    @Query() dto: PeriodDto,
  ) {
    return this.statisticsService.getCoworkingFeedbackAnalysis(id, dto);
  }

  @Get('export/raw-data')
  @ApiOperation({ summary: 'Экспорт сырых данных аренд и платежей в CSV' })
  @ApiResponse({
    status: 200,
    description: 'CSV файл с сырыми данными',
  })
  @ApiResponse({
    status: 400,
    description: 'Некорректные параметры запроса',
  })
  async exportRawData(@Query() dto: RawDataExportDto, @Res() res: Response) {
    try {
      const csvData = await this.statisticsService.exportRawData(dto);

      // Устанавливаем заголовки для скачивания файла
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="raw-data-${new Date().toISOString().split('T')[0]}.csv"`,
      );

      res.send(csvData);
    } catch (error) {
      throw new BadRequestException('Ошибка при экспорте данных');
    }
  }

  @Get('export/rentals')
  @ApiOperation({ summary: 'Экспорт данных аренд в CSV' })
  @ApiResponse({
    status: 200,
    description: 'CSV файл с данными аренд',
  })
  async exportRentalsData(
    @Query() dto: RawDataExportDto,
    @Res() res: Response,
  ) {
    const csvData = await this.statisticsService.exportRentalsData(dto);

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="rentals-${new Date().toISOString().split('T')[0]}.csv"`,
    );

    res.send(csvData);
  }

  @Get('export/payments')
  @ApiOperation({ summary: 'Экспорт данных платежей в CSV' })
  @ApiResponse({
    status: 200,
    description: 'CSV файл с данными платежей',
  })
  async exportPaymentsData(
    @Query() dto: RawDataExportDto,
    @Res() res: Response,
  ) {
    const csvData = await this.statisticsService.exportPaymentsData(dto);

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="payments-${new Date().toISOString().split('T')[0]}.csv"`,
    );

    res.send(csvData);
  }
}
