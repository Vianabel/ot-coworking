import { IsString } from 'class-validator';
import { ApiProperty } from "@nestjs/swagger";

export class FacilityCategoryDto {
    @IsString()
    @ApiProperty({example:'Table'})
    name: string;
}

export class CreateFacilityCategoryDto extends FacilityCategoryDto {}

export class UpdateFacilityCategoryDto extends FacilityCategoryDto {}
