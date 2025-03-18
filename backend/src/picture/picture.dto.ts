import {IsNumber, IsString} from "class-validator";

export class PictureDto{
    @IsString()
    linkToPicture:string

    @IsNumber()
    coworkingId:number
}

export class UpdatePictureDto{
    @IsNumber()
    id:number

    @IsString()
    linkToPicture:string

    @IsNumber()
    coworkingId:number
}

export class DeletePictureDto{
    @IsNumber()
    id:number
}