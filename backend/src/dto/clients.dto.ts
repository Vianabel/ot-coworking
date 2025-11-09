import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsPhoneNumber,
  IsString,
  MaxLength,
  MinLength,
} from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

export class ClientInfoDto {
  @IsOptional()
  @IsString({ message: "имя должно быть строкой" })
  @IsNotEmpty({ message: "название не должно быть пустым или состоять только из пробелов" })
  @MinLength(2, { message: "название должно содержать минимум 2 символа" })
  @MaxLength(50, { message: "название не должно превышать 50 символов" })
  @ApiProperty({ example: "Alex" })
  name?: string;

  @IsOptional()
  @IsEmail({}, { message: "указан некорректный email" })
  @ApiProperty({ example: "petrov@example.com" })
  email?: string;
}
