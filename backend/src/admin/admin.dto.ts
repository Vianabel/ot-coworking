import {IsString} from "class-validator";

export class CreateAdminDto{
    @IsString()
    login:string

    @IsString()
    password:string

    @IsString()
    firstName:string

    @IsString()
    lastName:string
}