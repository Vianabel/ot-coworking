import { IsDate } from 'class-validator';
import { Type } from 'class-transformer';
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
