import {
    IsString,
    IsStrongPassword,
    Validate,
    ValidationArguments,
    ValidatorConstraint,
    ValidatorConstraintInterface
} from 'class-validator';

@ValidatorConstraint({ name: 'PasswordMatch', async: false })
export class PasswordMatchValidator implements ValidatorConstraintInterface {
    validate(confirmPassword: any, args: ValidationArguments) {
        const dto = args.object as CreateUserDto;
        return confirmPassword === dto.password;
    }

    defaultMessage(args: ValidationArguments) {
        return 'Passwords do not match';
    }
}

export class CreateUserDto {
    @IsString()
    login: string;

    @IsStrongPassword()
    password: string;

    @IsString()
    @Validate(PasswordMatchValidator) //TODO:убрать это на фронт
    confirmPassword: string;
}

export class LoginUserDto{
    @IsString()
    login: string;

    @IsString()
    password: string;
}
