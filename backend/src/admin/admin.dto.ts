import {IsString} from "class-validator";
import {ApiProperty} from "@nestjs/swagger";

export class CreateAdminDto{
    @IsString()
    @ApiProperty({example:'Admin'})
    login:string

    @IsString()
    @ApiProperty({example:'Passw1234@'})
    password:string

    @IsString()
    @ApiProperty({example:'Jojoe'})
    firstName:string

    @IsString()
    @ApiProperty({example:'Billimon'})
    lastName:string
}