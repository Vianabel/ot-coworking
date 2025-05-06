import { IsNumber, IsString } from 'class-validator';
import {ApiProperty} from "@nestjs/swagger";

export class LocationDto {
    @IsString()
    @ApiProperty({ example: 'Belarus' })
    country: string;

    @IsString()
    @ApiProperty({ example: 'Minsk' })
    city: string;

    @IsString()
    @ApiProperty({ example: 'Independence Avenue 79' })
    street: string;

    @IsNumber()
    @ApiProperty({ example: 53.90094 })
    latitude:number;

    @IsNumber()
    @ApiProperty({ example: 27.56 })
    longitude:number;

    @IsString()
    @ApiProperty({ example: 'Business center "Nova"' })
    addres: string;
}

export class CreateLocationDto extends LocationDto {}

export class UpdateLocationDto extends LocationDto {}
