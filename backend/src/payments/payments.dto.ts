import {
    IsDate,
    Validate, ValidationArguments, ValidatorConstraint, ValidatorConstraintInterface,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

@ValidatorConstraint({ name: 'isAfter', async: false })
export class IsAfterConstraint implements ValidatorConstraintInterface {
    validate(value: Date, args: ValidationArguments) {
        const [relatedPropertyName] = args.constraints;
        const relatedValue = (args.object as any)[relatedPropertyName];
        return value instanceof Date && relatedValue instanceof Date && value > relatedValue;
    }
}

@ValidatorConstraint({ name: 'isNotPastDate', async: false })
export class IsNotPastDateConstraint implements ValidatorConstraintInterface {
    validate(date: Date): boolean {
        if (!(date instanceof Date)) return false;
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        return date >= today;
    }
}

export class CreatePaymentDto {
    @IsDate({ message: 'дата аренды должна быть корректной датой' })
    @Validate(IsNotPastDateConstraint, {
        message: 'дата аренды не может быть в прошлом',
    })
    @Type(() => Date)
    @ApiProperty({ example: '2025-03-25T00:00:00.000Z' })
    dateOfRent: Date;

    @IsDate({ message: 'время начала аренды должно быть корректной датой' })
    @Type(() => Date)
    @ApiProperty({ example: '2025-03-25T08:00:00.000Z' })
    timeStart: Date;

    @IsDate({ message: 'время окончания аренды должно быть корректной датой' })
    @Validate(IsAfterConstraint, ['timeStart'], {
        message: 'время окончания аренды должно быть позже времени начала',
    })
    @Type(() => Date)
    @ApiProperty({ example: '2025-03-25T10:00:00.000Z' })
    timeEnd: Date;
}
