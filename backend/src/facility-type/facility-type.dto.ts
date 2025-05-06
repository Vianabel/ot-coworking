import {IsArray, IsInt, IsNumber, Min} from 'class-validator';
import {ApiProperty} from "@nestjs/swagger";

export class FacilityTypeDto {
    @IsNumber()
    @ApiProperty({example:1})
    facilityCategoryId: number;
}

export class AddCoworkingFacilityTypesDto {
    @IsInt()
    coworkingId: number;

    @IsArray()
    @IsInt({ each: true })
    facilityTypeIds: number[];
}

export class UpdateCoworkingFacilityTypesDto {
    @IsInt()
    coworkingId: number;

    @IsArray()
    @IsInt({ each: true })
    facilityTypeIds: number[];
}

export class AddFacilityToCoworkingDto {
    @IsInt()
    coworkingId: number;

    @IsInt()
    facilityTypeId: number;

    @IsInt()
    @Min(1)
    quantity: number;
}

export class UpdateFacilityQuantityDto {
    @IsInt()
    coworkingId: number;

    @IsInt()
    facilityTypeId: number;

    @IsInt()
    @Min(0)
    newQuantity: number;
}

export class DeleteFacilityFromCoworkingDto {
    @IsInt()
    coworkingId: number;

    @IsInt()
    facilityTypeId: number;
}

export class CreateFacilityTypeDto extends FacilityTypeDto {}

export class UpdateFacilityTypeDto extends FacilityTypeDto {}
