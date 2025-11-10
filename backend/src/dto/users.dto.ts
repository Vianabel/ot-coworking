import { IsString, IsStrongPassword, Matches, IsEmail } from 'class-validator';
import { User } from '@prisma/client';
import { ApiProperty } from '@nestjs/swagger';

export class CreateUserDto {
  @ApiProperty({
    example: 'name.silv@yandex.by',
    description: 'Email пользователя',
  })
  @IsString({ message: 'email должен быть строкой' })
  @Matches(/\S/, {
    message: 'email не должен быть пустым или состоять только из пробелов',
  })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'passW123@', description: 'Пароль пользователя' })
  @IsStrongPassword(
    {
      minLength: 8,
      minLowercase: 1,
      minUppercase: 1,
      minNumbers: 1,
      minSymbols: 1,
    },
    {
      message:
        'пароль должен содержать минимум 8 символов, включая заглавную букву, строчную букву, цифру и специальный символ',
    },
  )
  password: string;
}

export class LoginUserDto extends CreateUserDto {}

export class UserPayloadDto {
  constructor(user: Pick<User, 'id' | 'email' | 'googleId' | 'role'>) {
    this.id = user.id;
    this.email = user.email;
    this.googleId = user.googleId || '';
    this.role = user.role;
  }

  @ApiProperty({ example: '1', description: 'ID пользователя' })
  id: string;
  @ApiProperty({
    example: 'user@example.com',
    description: 'Email пользователя',
  })
  email: string;
  @ApiProperty({ example: 'googleId', description: 'Google id аккаунта' })
  googleId?: string;
  @ApiProperty({ example: 'user', description: 'Роль пользователя' })
  role: string;
}
