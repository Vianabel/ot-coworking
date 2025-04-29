import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsString } from 'class-validator';
import {Type} from "class-transformer";

export class CreatePictureDto {
    @IsNumber()
    @Type(() => Number)
    @ApiProperty({ type: Number, example: 1 })
    coworkingId: number;

    @IsString()
    @ApiProperty({ example: '/uploads/filename.jpg' })
    linkToPicture: string;
}

export class UploadPictureDto {
    @IsNumber()
    @Type(() => Number)
    @ApiProperty({ type: Number, example: 1 })
    coworkingId: number;
}

export class UpdatePictureDto {
    @IsNumber()
    @ApiProperty({ example: 1 })
    coworkingId?: number;

    @IsString()
    @ApiProperty({ example: '/uploads/new-filename.jpg' })
    linkToPicture?: string;
}

export class PictureDto {
    @IsNumber()
    @Type(() => Number)
    @ApiProperty({ example: 1 })
    coworkingId: number;

    @IsString()
    @ApiProperty({ example: '/uploads/filename.jpg' })
    linkToPicture: string;
}


export class DeletePictureDto {}