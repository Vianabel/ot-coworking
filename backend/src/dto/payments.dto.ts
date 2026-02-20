import { IsDate, IsArray, IsInt, Min, Max } from 'class-validator';
import { Type, Transform } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class CreatePaymentDto {
  @IsDate({ message: 'Дата аренды должна быть корректной датой' })
  @Type(() => Date)
  @ApiProperty({ example: '2025-03-25T00:00:00.000Z' })
  dateOfRent: Date;

  @IsDate({ message: 'Время начала аренды должно быть корректной датой' })
  @Type(() => Date)
  @ApiProperty({ example: '2025-03-25T08:00:00.000Z' })
  timeStart: Date;

  @IsDate({ message: 'Время окончания аренды должно быть корректной датой' })
  @Type(() => Date)
  @ApiProperty({ example: '2025-03-25T10:00:00.000Z' })
  timeEnd: Date;
}

export class CreateMultiDayRentalDto {
  @IsArray({ message: 'Должен быть массив дат' })
  @IsDate({ each: true, message: 'Каждая дата должна быть корректной датой' })
  @Type(() => Date)
  @ApiProperty({ example: ['2025-03-25T00:00:00.000Z', '2025-03-26T00:00:00.000Z'] })
  dates: Date[];

  @IsInt({ message: 'Время начала должно быть целым числом (час)' })
  @Min(0)
  @Max(23)
  @Type(() => Number)
  @ApiProperty({ example: 10, description: 'Час начала аренды (например, 10 для 10:00)' })
  timeStart: number;

  @IsInt({ message: 'Время окончания должно быть целым числом (час)' })
  @Min(1)
  @Max(24)
  @Type(() => Number)
  @ApiProperty({ example: 14, description: 'Час окончания аренды (например, 14 для 14:00)' })
  timeEnd: number;
}

export class ExtendRentalDto {
  @IsDate({ message: 'Новое время окончания должно быть корректной датой' })
  @Type(() => Date)
  @ApiProperty({ example: '2025-03-25T12:00:00.000Z' })
  newEndTime: Date;
}

export class ExpandBackwardRentalDto {
  @IsDate({ message: 'Новое время начала должно быть корректной датой' })
  @Type(() => Date)
  @ApiProperty({ example: '2025-03-25T08:00:00.000Z' })
  newStartTime: Date;
}

export class ExtendRentalForDayDto {
  @IsDate({ message: 'Дата должна быть корректной датой' })
  @Type(() => Date)
  @ApiProperty({ example: '2025-03-25T00:00:00.000Z', description: 'Дата дня для продления' })
  date: Date;

  @IsDate({ message: 'Новое время окончания должно быть корректной датой' })
  @Type(() => Date)
  @ApiProperty({ example: '2025-03-25T18:00:00.000Z' })
  newEndTime: Date;
}

export class ExpandBackwardRentalForDayDto {
  @IsDate({ message: 'Дата должна быть корректной датой' })
  @Type(() => Date)
  @ApiProperty({ example: '2025-03-25T00:00:00.000Z', description: 'Дата дня для расширения' })
  date: Date;

  @IsDate({ message: 'Новое время начала должно быть корректной датой' })
  @Type(() => Date)
  @ApiProperty({ example: '2025-03-25T08:00:00.000Z' })
  newStartTime: Date;
}

export class PartialRefundDto {
  @IsDate({ message: 'Дата отмены должна быть корректной датой' })
  @Type(() => Date)
  @ApiProperty({ example: '2025-03-25T00:00:00.000Z', description: 'Дата, на которую пользователь отменяет аренду' })
  cancellationDate: Date;
}
