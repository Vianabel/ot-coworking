import {
    IsArray,
    IsInt,
    IsNumber,
    Min,
    ArrayNotEmpty,
    IsPositive,
    IsNotEmpty,
} from 'class-validator';
import { ApiProperty } from "@nestjs/swagger";

export class FacilityTypeDto {
    @IsNumber({}, { message: 'ID категории должен быть числом' })
    @IsPositive({ message: 'ID категории должен быть положительным числом' })
    @ApiProperty({ example: 1 })
    facilityCategoryId: number;
}

export class AddCoworkingFacilityTypesDto {
    @IsInt({ message: 'ID коворкинга должен быть целым числом' })
    @Min(0, { message: 'ID коворкинга должно быть положительным' })
    @ApiProperty({ example: 1 })
    coworkingId: number;

    @IsArray({ message: 'facilityTypeIds должен быть массивом' })
    @ArrayNotEmpty({ message: 'facilityTypeIds не должен быть пустым массивом' })
    @IsInt({ each: true, message: 'Каждый элемент в facilityTypeIds должен быть целым числом' })
    @ApiProperty({ example: [1, 2, 3] })
    facilityTypeIds: number[];
}

export class UpdateCoworkingFacilityTypesDto {
    @IsInt({ message: 'ID коворкинга должен быть целым числом' })
    @Min(0, { message: 'ID коворкинга должно быть положительным' })
    @ApiProperty({ example: 1 })
    coworkingId: number;

    @IsArray({ message: 'facilityTypeIds должен быть массивом' })
    @ArrayNotEmpty({ message: 'facilityTypeIds не должен быть пустым массивом' })
    @IsInt({ each: true, message: 'Каждый элемент в facilityTypeIds должен быть целым числом' })
    @ApiProperty({ example: [1, 2, 3] })
    facilityTypeIds: number[];
}

export class AddFacilityToCoworkingDto {
    @IsInt({ message: 'ID коворкинга должен быть целым числом' })
    @Min(0, { message: 'ID коворкинга должно быть положительным' })
    @ApiProperty({ example: 1 })
    coworkingId: number;

    @IsInt({ message: 'ID типа оборудования должен быть целым числом' })
    @Min(0, { message: 'ID типа оборудования должно быть положительным' })
    @ApiProperty({ example: 1 })
    facilityTypeId: number;

    @IsInt({ message: 'количество должно быть целым числом' })
    @Min(0, { message: 'количество должно быть не меньше 1' })
    @ApiProperty({ example: 5 })
    quantity: number;
}

export class UpdateFacilityQuantityDto {
    @IsInt({ message: 'ID коворкинга должен быть целым числом' })
    @Min(0, { message: 'ID коворкинга должно быть положительным' })
    @ApiProperty({ example: 1 })
    coworkingId: number;

    @IsInt({ message: 'ID типа оборудования должен быть целым числом' })
    @Min(0, { message: 'ID типа оборудования должно быть положительным' })
    @ApiProperty({ example: 1 })
    facilityTypeId: number;

    @IsInt({ message: 'новое количество должно быть целым числом' })
    @Min(0, { message: 'новое количество не может быть отрицательным' })
    @ApiProperty({ example: 10 })
    newQuantity: number;
}

export class DeleteFacilityFromCoworkingDto {
    @IsInt({ message: 'ID коворкинга должен быть целым числом' })
    @Min(0, { message: 'ID коворкинга должно быть положительным' })
    @ApiProperty({ example: 1 })
    coworkingId: number;

    @IsInt({ message: 'ID типа оборудования должен быть целым числом' })
    @Min(0, { message: 'ID типа оборудования должно быть положительным' })
    @ApiProperty({ example: 1 })
    facilityTypeId: number;
}

export class CreateFacilityTypeDto extends FacilityTypeDto {}

export class UpdateFacilityTypeDto extends FacilityTypeDto {}
