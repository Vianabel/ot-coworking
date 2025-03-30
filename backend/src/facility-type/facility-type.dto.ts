import { IsNumber } from 'class-validator';
import {ApiProperty} from "@nestjs/swagger";

export class FacilityTypeDto {
    @IsNumber()
    @ApiProperty({example:1})
    facilityCategoryId: number;
}

export class CreateFacilityTypeDto extends FacilityTypeDto {}

export class UpdateFacilityTypeDto extends FacilityTypeDto {}
