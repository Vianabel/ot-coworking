import { ApiProperty } from '@nestjs/swagger';
import {
  IsOptional,
  IsDateString,
  IsInt,
  IsIn,
  IsBoolean,
  IsString,
} from 'class-validator';

export class PeriodDto {
  @ApiProperty({
    required: false,
    description: 'Начальная дата периода (YYYY-MM-DD)',
  })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiProperty({
    required: false,
    description: 'Конечная дата периода (YYYY-MM-DD)',
  })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiProperty({ enum: ['day', 'week', 'month', 'quarter'], required: false })
  @IsOptional()
  @IsIn(['day', 'week', 'month', 'quarter'])
  period?: string;
}

export class CoworkingStatsDto extends PeriodDto {
  @ApiProperty({ required: false, description: 'Лимит для топа коворкингов' })
  @IsOptional()
  @IsInt()
  limit?: number;

  @ApiProperty({ required: false, description: 'ID конкретного коворкинга' })
  @IsOptional()
  @IsInt()
  coworkingId?: number;

  @ApiProperty({ required: false, description: 'Сортировка (asc/desc)' })
  @IsOptional()
  @IsString()
  sort?: string = 'desc';
}

export class CoworkingOccupancyDto extends PeriodDto {
  @ApiProperty({ required: false, description: 'ID конкретного коворкинга' })
  @IsOptional()
  @IsInt()
  coworkingId?: number;

  @ApiProperty({ required: false, description: 'Включить детали по дням' })
  @IsOptional()
  @IsBoolean()
  detailed?: boolean;
}

export class PeakHoursDto extends PeriodDto {
  @ApiProperty({ required: false, description: 'ID конкретного коворкинга' })
  @IsOptional()
  @IsInt()
  coworkingId?: number;

  @ApiProperty({
    required: false,
    description: 'Группировка по часам (true) или 30-минуткам (false)',
  })
  @IsOptional()
  @IsBoolean()
  byHour?: boolean = true;
}

export class UserStatsDto extends PeriodDto {
  @ApiProperty({
    required: false,
    description:
      'Минимальное количество бронирований для активных пользователей',
  })
  @IsOptional()
  @IsInt()
  minBookings?: number = 2;

  @ApiProperty({ required: false, description: 'Лимит для топа пользователей' })
  @IsOptional()
  @IsInt()
  limit?: number = 10;

  @ApiProperty({
    required: false,
    description: 'Включить детальную информацию о пользователях',
  })
  @IsOptional()
  @IsBoolean()
  detailed?: boolean = false;
}

export class UserConversionDto extends PeriodDto {
  @ApiProperty({
    required: false,
    description: 'Период для отслеживания первой аренды (в днях)',
  })
  @IsOptional()
  @IsInt()
  conversionWindow?: number = 30;
}

export class CoworkingRatingDto extends PeriodDto {
  @ApiProperty({ required: false, description: 'ID конкретного коворкинга' })
  @IsOptional()
  @IsInt()
  coworkingId?: number;

  @ApiProperty({
    required: false,
    description: 'Минимальное количество отзывов для включения в рейтинг',
  })
  @IsOptional()
  @IsInt()
  minReviews?: number = 1;

  @ApiProperty({ required: false, description: 'Лимит для топа коворкингов' })
  @IsOptional()
  @IsInt()
  limit?: number;

  @ApiProperty({
    required: false,
    description: 'Включить только активные коворкинги',
  })
  @IsOptional()
  @IsBoolean()
  activeOnly?: boolean = true;
}

export class TimeOccupancyDto extends PeriodDto {
  @ApiProperty({ required: false, description: 'ID конкретного коворкинга' })
  @IsOptional()
  @IsInt()
  coworkingId?: number;

  @ApiProperty({ required: false, description: 'Группировка по часам' })
  @IsOptional()
  @IsBoolean()
  byHour?: boolean = true;

  @ApiProperty({
    required: false,
    description: 'Показывать в процентах от общего времени',
  })
  @IsOptional()
  @IsBoolean()
  asPercentage?: boolean = true;
}

export class FeedbackStatsDto extends PeriodDto {
  @ApiProperty({ required: false, description: 'ID конкретного коворкинга' })
  @IsOptional()
  @IsInt()
  coworkingId?: number;

  @ApiProperty({ required: false, description: 'Лимит для топа коворкингов' })
  @IsOptional()
  @IsInt()
  limit?: number;

  @ApiProperty({
    required: false,
    description: 'Минимальный рейтинг для фильтрации',
  })
  @IsOptional()
  @IsInt()
  minRating?: number;

  @ApiProperty({
    required: false,
    description: 'Максимальный рейтинг для фильтрации',
  })
  @IsOptional()
  @IsInt()
  maxRating?: number;
}

export class TextAnalyticsDto extends PeriodDto {
  @ApiProperty({ required: false, description: 'ID конкретного коворкинга' })
  @IsOptional()
  @IsInt()
  coworkingId?: number;

  @ApiProperty({
    required: false,
    description: 'Количество самых частых слов для вывода',
  })
  @IsOptional()
  @IsInt()
  topWords?: number = 20;

  @ApiProperty({ required: false, description: 'Минимальная длина слова' })
  @IsOptional()
  @IsInt()
  minWordLength?: number = 3;

  @ApiProperty({ required: false, description: 'Фильтровать по рейтингу' })
  @IsOptional()
  @IsInt()
  rating?: number;

  @ApiProperty({
    required: false,
    description: 'Исключать стоп-слова (русские и английские)',
  })
  @IsOptional()
  @IsBoolean()
  excludeStopWords?: boolean = true;
}
