import {
    IsString,
    IsNotEmpty,
    MinLength,
    MaxLength,
    IsNumber,
    Min,
    Max,
} from 'class-validator';
import { ApiProperty } from "@nestjs/swagger";

export class LocationDto {
    @IsString({ message: 'страна должна быть строкой' })
    @IsNotEmpty({ message: 'страна не должна быть пустой или состоять только из пробелов' })
    @MinLength(2, { message: 'страна должна содержать минимум 2 символа' })
    @MaxLength(100, { message: 'страна не должна превышать 100 символов' })
    @ApiProperty({ example: 'Belarus' })
    country: string;

    @IsString({ message: 'город должен быть строкой' })
    @IsNotEmpty({ message: 'город не должен быть пустым или состоять только из пробелов' })
    @MinLength(2, { message: 'город должен содержать минимум 2 символа' })
    @MaxLength(100, { message: 'город не должен превышать 100 символов' })
    @ApiProperty({ example: 'Minsk' })
    city: string;

    @IsString({ message: 'улица должна быть строкой' })
    @IsNotEmpty({ message: 'улица не должна быть пустой или состоять только из пробелов' })
    @MinLength(3, { message: 'улица должна содержать минимум 3 символа' })
    @MaxLength(200, { message: 'улица не должна превышать 200 символов' })
    @ApiProperty({ example: 'Independence Avenue 79' })
    street: string;

    @IsNumber({}, { message: 'широта должна быть числом' })
    @Min(-90, { message: 'широта не может быть меньше -90' })
    @Max(90, { message: 'широта не может быть больше 90' })
    @ApiProperty({ example: 53.90094 })
    latitude: number;

    @IsNumber({}, { message: 'долгота должна быть числом' })
    @Min(-180, { message: 'долгота не может быть меньше -180' })
    @Max(180, { message: 'долгота не может быть больше 180' })
    @ApiProperty({ example: 27.56 })
    longitude: number;

    @IsString({ message: 'адрес должен быть строкой' })
    @IsNotEmpty({ message: 'адрес не должен быть пустым или состоять только из пробелов' })
    @MinLength(3, { message: 'адрес должен содержать минимум 3 символа' })
    @MaxLength(200, { message: 'адрес не должен превышать 200 символов' })
    @ApiProperty({ example: 'Business center "Nova"' })
    addres: string;
}

export class CreateLocationDto extends LocationDto {}

export class UpdateLocationDto extends LocationDto {}
