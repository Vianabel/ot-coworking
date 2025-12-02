import { ApiProperty } from '@nestjs/swagger';
import {
  IsOptional,
  IsDateString,
  IsInt,
  IsIn,
  IsBoolean,
  IsString,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';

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
  @Type(() => Number)
  @IsInt()
  limit?: number;

  @ApiProperty({ required: false, description: 'ID конкретного коворкинга' })
  @IsOptional()
  @Type(() => Number)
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
  @Type(() => Number)
  @IsInt()
  coworkingId?: number;

  @ApiProperty({ required: false, description: 'Включить детали по дням' })
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  detailed?: boolean;
}

export class PeakHoursDto extends PeriodDto {
  @ApiProperty({ required: false, description: 'ID конкретного коворкинга' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  coworkingId?: number;

  @ApiProperty({
    required: false,
    description: 'Группировка по часам (true) или 30-минуткам (false)',
  })
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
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
  @Type(() => Number)
  @IsInt()
  minBookings?: number = 2;

  @ApiProperty({ required: false, description: 'Лимит для топа пользователей' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  limit?: number = 10;

  @ApiProperty({
    required: false,
    description: 'Включить детальную информацию о пользователях',
  })
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  detailed?: boolean = false;
}

export class UserConversionDto extends PeriodDto {
  @ApiProperty({
    required: false,
    description: 'Период для отслеживания первой аренды (в днях)',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  conversionWindow?: number = 30;
}

export class CoworkingRatingDto extends PeriodDto {
  @ApiProperty({ required: false, description: 'ID конкретного коворкинга' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  coworkingId?: number;

  @ApiProperty({
    required: false,
    description: 'Минимальное количество отзывов для включения в рейтинг',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  minReviews?: number = 1;

  @ApiProperty({ required: false, description: 'Лимит для топа коворкингов' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  limit?: number;

  @ApiProperty({
    required: false,
    description: 'Включить только активные коворкинги',
  })
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  activeOnly?: boolean = true;
}

export class TimeOccupancyDto extends PeriodDto {
  @ApiProperty({ required: false, description: 'ID конкретного коворкинга' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  coworkingId?: number;

  @ApiProperty({ required: false, description: 'Группировка по часам' })
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  byHour?: boolean = true;

  @ApiProperty({
    required: false,
    description: 'Показывать в процентах от общего времени',
  })
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  asPercentage?: boolean = true;
}

export class FeedbackStatsDto extends PeriodDto {
  @ApiProperty({ required: false, description: 'ID конкретного коворкинга' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  coworkingId?: number;

  @ApiProperty({ required: false, description: 'Лимит для топа коворкингов' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  limit?: number;

  @ApiProperty({
    required: false,
    description: 'Минимальный рейтинг для фильтрации',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  minRating?: number;

  @ApiProperty({
    required: false,
    description: 'Максимальный рейтинг для фильтрации',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  maxRating?: number;
}

export class TextAnalyticsDto extends PeriodDto {
  @ApiProperty({ required: false, description: 'ID конкретного коворкинга' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  coworkingId?: number;

  @ApiProperty({
    required: false,
    description: 'Количество самых частых слов для вывода',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  topWords?: number = 20;

  @ApiProperty({ required: false, description: 'Минимальная длина слова' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  minWordLength?: number = 3;

  @ApiProperty({ required: false, description: 'Фильтровать по рейтингу' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  rating?: number;

  @ApiProperty({
    required: false,
    description: 'Исключать стоп-слова (русские и английские)',
  })
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  excludeStopWords?: boolean = true;
}

export class RawDataExportDto extends PeriodDto {
  @ApiProperty({
    required: false,
    description: 'ID конкретного пользователя для фильтрации',
  })
  @IsOptional()
  @IsString()
  userId?: string;

  @ApiProperty({
    required: false,
    description: 'ID конкретного коворкинга для фильтрации',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  coworkingId?: number;

  @ApiProperty({
    required: false,
    description: 'Тип данных для экспорта (rentals, payments, all)',
  })
  @IsOptional()
  @IsIn(['rentals', 'payments', 'all'])
  dataType?: string = 'all';

  @ApiProperty({
    required: false,
    description: 'Включить только завершенные/оплаченные записи',
  })
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  completedOnly?: boolean = false;
}
