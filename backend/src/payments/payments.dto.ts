import {
    IsDate,
    Validate, ValidationArguments, ValidatorConstraint, ValidatorConstraintInterface,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

@ValidatorConstraint({ name: 'isNotPastDate', async: false })
export class IsNotPastDateConstraint implements ValidatorConstraintInterface {
    validate(date: Date): boolean {
        if (!(date instanceof Date)) return false;
        return date >= new Date();
    }
}

@ValidatorConstraint({ name: 'isAfter', async: false })
export class IsAfterConstraint implements ValidatorConstraintInterface {
    validate(value: Date, args: ValidationArguments) {
        const [relatedPropertyName] = args.constraints;
        const relatedValue = (args.object as any)[relatedPropertyName];
        return value > relatedValue;
    }
}

export class CreatePaymentDto {
    // @IsDate({ message: 'Время начала должно быть корректной датой' })
    // @Type(() => Date)
    // @Validate(IsNotPastDateConstraint, { message: 'Время начала не может быть в прошлом' })
    // @ApiProperty({ example: '2025-03-25T08:00:00.000Z' })
    // timeStart: Date;

    // @IsDate({ message: 'Время окончания должно быть корректной датой' })
    // @Type(() => Date)
    // @Validate(IsAfterConstraint, ['timeStart'], {
    //     message: 'Время окончания должно быть позже времени начала'
    // })
    // @ApiProperty({ example: '2025-03-25T10:00:00.000Z' })
    // timeEnd: Date;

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