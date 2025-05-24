import {
    IsBoolean,
    IsDate,
    IsNumber,
    IsString,
    Min,
    Max,
    MinLength,
    MaxLength,
    IsNotEmpty
} from "class-validator";
import { Type } from "class-transformer";
import { ApiProperty } from "@nestjs/swagger";

export class CoworkingDto {
    @IsString({ message: 'название должно быть строкой' })
    @IsNotEmpty({ message: 'название не должно быть пустым или состоять только из пробелов' })
    @MinLength(2, { message: 'название должно содержать минимум 2 символа' })
    @MaxLength(50, { message: 'название не должно превышать 50 символов' })
    @ApiProperty({ example: 'Pinky room' })
    name: string;

    @IsNumber({}, { message: 'вместимость должна быть числом' })
    @Min(1, { message: 'вместимость не может быть меньше 1' })
    @Max(100, { message: 'вместимость не может превышать 100' })
    @ApiProperty({ example: 20 })
    capacity: number;

    @IsDate({ message: 'время открытия должно быть датой' })
    @Type(() => Date)
    @ApiProperty({ example: '2025-03-25T08:00:00.000Z' })
    openingTime: Date;

    @IsDate({ message: 'время закрытия должно быть датой' })
    @Type(() => Date)
    @ApiProperty({ example: '2025-03-25T20:00:00.000Z' })
    closingTime: Date;

    @IsString({ message: 'описание должно быть строкой' })
    @IsNotEmpty({ message: 'описание не должно быть пустым' })
    @MinLength(10, { message: 'описание должно содержать минимум 10 символов' })
    @MaxLength(500, { message: 'описание не должно превышать 500 символов' })
    @ApiProperty({ example: 'Big pink room' })
    description: string;

    @IsDate({ message: 'дата открытия должна быть датой' })
    @Type(() => Date)
    @ApiProperty({ example: '2025-01-01T00:00:00.000Z' })
    dateWhenOpen: Date;

    @IsBoolean({ message: 'статус должен быть булевым значением (true или false)' })
    @ApiProperty({ example: true })
    status: boolean;

    @IsNumber({}, { message: 'ID адреса должен быть числом' })
    @Min(0, { message: 'ID адреса должно быть положительным числом' })
    @ApiProperty({ example: 1 })
    locationId: number;

    @IsNumber({}, { message: 'ID категории должен быть числом' })
    @Min(0, { message: 'ID категории должно быть положительным числом' })
    @ApiProperty({ example: 1 })
    categoryId: number;

    @IsNumber(
        { maxDecimalPlaces: 2 },
        { message: 'цена должна быть числом с максимум двумя десятичными знаками' }
    )
    @Min(0, { message: 'цена не может быть меньше 0' })
    @ApiProperty({ example: 15.50, description: 'фиксированная цена за единицу времени' })
    price: number;
}

export class CreateCoworkingDto extends CoworkingDto {}

export class UpdateCoworkingDto extends CoworkingDto {}
