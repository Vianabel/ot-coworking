import {IsNumber, IsString} from "class-validator";
import {ApiProperty} from "@nestjs/swagger";

export class PictureDto{
    @IsString()
    @ApiProperty({example:'/link'})
    linkToPicture:string

    @IsNumber()
    @ApiProperty({example:1})
    coworkingId:number
}

export class UpdatePictureDto extends PictureDto{}

export class DeletePictureDto{}