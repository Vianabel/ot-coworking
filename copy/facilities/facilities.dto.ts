import { IsNumber } from 'class-validator';
import {ApiProperty} from "@nestjs/swagger";

export class FacilitiesDto {
    @IsNumber()
    @ApiProperty({example:1})
    coworkingId: number;

    @IsNumber()
    @ApiProperty({example:1})
    facilityTypeId: number;
}

export class CreateFacilitiesDto extends FacilitiesDto {}

export class UpdateFacilitiesDto extends FacilitiesDto {}
