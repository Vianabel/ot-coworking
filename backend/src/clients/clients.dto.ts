import {IsEmail, IsOptional, IsPhoneNumber, IsString} from "class-validator";
import {ApiProperty} from "@nestjs/swagger";

export class ClientInfoDto {
    @IsOptional()
    @IsString()
    @ApiProperty({example:'Alex'})
    firstName?: string;

    @IsOptional()
    @IsString()
    @ApiProperty({example:'Petrov'})
    lastName?: string;

    @IsOptional()
    @IsEmail()
    @ApiProperty({example:'Petrov'})
    email?: string;

    @IsOptional()
    @IsPhoneNumber()
    @ApiProperty({example:'+375291234567'})
    phoneNumber?: string;
}


