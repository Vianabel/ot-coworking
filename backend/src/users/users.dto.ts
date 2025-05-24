import {
    IsString,
    IsStrongPassword,
    Validate,
    ValidationArguments,
    ValidatorConstraint,
    ValidatorConstraintInterface,
    Matches,
    MaxLength,
    MinLength
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

@ValidatorConstraint({ name: 'PasswordMatch', async: false })
export class PasswordMatchValidator implements ValidatorConstraintInterface {
    validate(confirmPassword: any, args: ValidationArguments) {
        const dto = args.object as CreateUserDto;
        return confirmPassword === dto.password;
    }

    defaultMessage(args: ValidationArguments) {
        return 'пароли не совпадают';
    }
}

export class CreateUserDto {
    @IsString({ message: 'логин должен быть строкой' })
    @Matches(/\S/, { message: 'логин не должен быть пустым или состоять только из пробелов' })
    @MinLength(4, { message: 'логин должен содержать минимум 4 символа' })
    @MaxLength(20, { message: 'логин не должен превышать 20 символов' })
    @ApiProperty({ example: 'testUser123' })
    login: string;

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
    @ApiProperty({ example: 'StrongPassword1234@' })
    password: string;

    @IsString({ message: 'повтор пароля должен быть строкой' })
    @Validate(PasswordMatchValidator, {
        message: 'пароли не совпадают',
    })
    @ApiProperty({ example: 'StrongPassword1234@' })
    confirmPassword: string;
}

export class LoginUserDto {
    @IsString({ message: 'логин должен быть строкой' })
    @Matches(/\S/, { message: 'логин не должен быть пустым или состоять только из пробелов' })
    @ApiProperty({ example: 'testUser123' })
    login: string;

    @IsString({ message: 'пароль должен быть строкой' })
    @Matches(/\S/, { message: 'пароль не должен быть пустым или состоять только из пробелов' })
    @ApiProperty({ example: 'StrongPassword1234@' })
    password: string;
}
