import {
    IsString,
    IsStrongPassword,
    Validate,
    ValidationArguments,
    ValidatorConstraint,
    ValidatorConstraintInterface
} from 'class-validator';
import {ApiProperty} from "@nestjs/swagger";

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
    @ApiProperty({example:'testUser123'})
    login: string;

    @IsStrongPassword()
    @ApiProperty({example:'StrongPassword1234@'})
    password: string;

    @IsString()
    @Validate(PasswordMatchValidator) //TODO:убрать это на фронт
    @ApiProperty({example:'StrongPassword1234@'})
    confirmPassword: string;
}

export class LoginUserDto{
    @IsString()
    @ApiProperty({example:'testUser123'})
    login: string;

    @IsString()
    @ApiProperty({example:'StrongPassword1234@'})
    password: string;
}
