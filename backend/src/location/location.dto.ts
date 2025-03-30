import { IsNumber, IsString } from 'class-validator';
import {ApiProperty} from "@nestjs/swagger";

export class LocationDto {
    @IsNumber()
    @ApiProperty({example:53.900601})
    latitude: number;

    @IsNumber()
    @ApiProperty({example:27.559023})
    longitude: number;

    @IsString()
    @ApiProperty({example:'Independence Avenue 79'})
    addres: string;
}

export class CreateLocationDto extends LocationDto {}

export class UpdateLocationDto extends LocationDto {}
