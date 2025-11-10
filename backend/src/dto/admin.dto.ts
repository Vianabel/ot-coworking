import { IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateAdminDto {
  @IsString({ message: 'логин должен быть строкой' })
  @IsNotEmpty({
    message: 'логин не должно быть пустым или состоять только из пробелов',
  })
  @MinLength(4, { message: 'логин должен быть не короче 4 символов' })
  @MaxLength(20, { message: 'логин должен быть не длиннее 20 символов' })
  @ApiProperty({ example: 'Admin' })
  login: string;

  @IsString({ message: 'пароль должен быть строкой' })
  @IsNotEmpty({
    message: 'пароль не должно быть пустым или состоять только из пробелов',
  })
  @MinLength(6, { message: 'пароль должен быть длиннее или равен 6 символам' })
  @ApiProperty({ example: 'Passw1234@' })
  password: string;

  @IsNotEmpty({
    message: 'имя не должно быть пустым или состоять только из пробелов',
  })
  @IsString({ message: 'имя должно быть строкой' })
  @ApiProperty({ example: 'Jojoe' })
  firstName: string;

  @IsNotEmpty({
    message: 'фамилия не должно быть пустым или состоять только из пробелов',
  })
  @IsString({ message: 'фамилия должна быть строкой' })
  @ApiProperty({ example: 'Billimon' })
  lastName: string;
}
