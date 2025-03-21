import {IsEmail, IsOptional, IsPhoneNumber, IsString} from "class-validator";

export class ClientInfoDto {
    @IsOptional()
    @IsString()
    firstName?: string;

    @IsOptional()
    @IsString()
    lastName?: string;

    @IsOptional()
    @IsEmail()
    email?: string;

    @IsOptional()
    @IsPhoneNumber()
    phoneNumber?: string;
}


