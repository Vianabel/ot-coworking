import { IsNumber } from 'class-validator';

export class FacilityTypeDto {
    @IsNumber()
    facilityCategoryId: number;
}

export class CreateFacilityTypeDto extends FacilityTypeDto {}

export class UpdateFacilityTypeDto extends FacilityTypeDto {}
