import {IsNumber, IsString} from "class-validator";

export class PictureDto{
    @IsString()
    linkToPicture:string

    @IsNumber()
    coworkingId:number
}

export class UpdatePictureDto extends PictureDto{
}

export class DeletePictureDto{
}