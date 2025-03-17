import {IsEmail, IsPhoneNumber, IsString} from "class-validator";

export class ClientInfoDto {
    @IsString()
    firstName?: string;

    @IsString()
    lastName?: string;

    @IsEmail()
    email?: string;

    @IsPhoneNumber()
    phoneNumber?: string;
}


