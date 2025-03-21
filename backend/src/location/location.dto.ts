import { IsNumber, IsString } from 'class-validator';

export class LocationDto {
    @IsNumber()
    latitude: number;

    @IsNumber()
    longitude: number;

    @IsString()
    addres: string;
}

export class CreateLocationDto extends LocationDto {}

export class UpdateLocationDto extends LocationDto {}
