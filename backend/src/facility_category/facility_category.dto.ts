import { IsString } from 'class-validator';

export class FacilityCategoryDto {
    @IsString()
    name: string;
}

export class CreateFacilityCategoryDto extends FacilityCategoryDto {}

export class UpdateFacilityCategoryDto extends FacilityCategoryDto {}
