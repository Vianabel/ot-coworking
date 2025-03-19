import { IsNumber } from 'class-validator';

export class FacilitiesDto {
    @IsNumber()
    coworkingId: number;

    @IsNumber()
    facilityTypeId: number;
}

export class CreateFacilitiesDto extends FacilitiesDto {}

export class UpdateFacilitiesDto extends FacilitiesDto {}
