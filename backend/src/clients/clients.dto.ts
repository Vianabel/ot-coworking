import {IsEmail, IsNotEmpty, IsOptional, IsPhoneNumber, IsString, MaxLength, MinLength} from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

export class ClientInfoDto {
    @IsOptional()
    @IsString({ message: 'имя должно быть строкой' })
    @IsNotEmpty({ message: 'название не должно быть пустым или состоять только из пробелов' })
    @MinLength(2, { message: 'название должно содержать минимум 2 символа' })
    @MaxLength(50, { message: 'название не должно превышать 50 символов' })
    @ApiProperty({ example: 'Alex' })
    firstName?: string;

    @IsOptional()
    @IsString({ message: 'фамилия должна быть строкой' })
    @IsNotEmpty({ message: 'название не должно быть пустым или состоять только из пробелов' })
    @MinLength(2, { message: 'название должно содержать минимум 2 символа' })
    @MaxLength(50, { message: 'название не должно превышать 50 символов' })
    @ApiProperty({ example: 'Petrov' })
    lastName?: string;

    @IsOptional()
    @IsEmail({}, { message: 'указан некорректный email' })
    @ApiProperty({ example: 'petrov@example.com' })
    email?: string;

    @IsOptional()
    @IsString({ message: 'телефон должен быть строкой' })
    @IsNotEmpty({ message: 'телефон не должно быть пустым или состоять только из пробелов' })
    @MinLength(4, { message: 'телефон должно содержать минимум 4 символа' })
    @MaxLength(17, { message: 'телефон не должно превышать 17 символов' })
    @ApiProperty({ example: '+375291234567' })
    phoneNumber?: string;
}
