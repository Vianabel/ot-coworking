import { ApiProperty } from '@nestjs/swagger';
import {
    IsInt,
    IsOptional,
    IsString,
    Matches,
    Min,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreatePictureDto {
    @IsInt({ message: 'ID коворкинга должен быть целым числом' })
    @Min(0, { message: 'ID коворкинга должно быть положительным числом' })
    @Type(() => Number)
    @ApiProperty({ type: Number, example: 1 })
    coworkingId: number;

    @IsString({ message: 'ссылка на изображение должна быть строкой' })
    @Matches(/^\/uploads\/.+\.(jpg|jpeg|png|gif)$/, {
        message: 'ссылка должна начинаться с /uploads/ и содержать корректное имя файла изображения',
    })
    @ApiProperty({ example: '/uploads/filename.jpg' })
    linkToPicture: string;
}

export class UploadPictureDto {
    @IsInt({ message: 'ID коворкинга должен быть целым числом' })
    @Min(0, { message: 'ID коворкинга должно быть положительным числом' })
    @Type(() => Number)
    @ApiProperty({ type: Number, example: 1 })
    coworkingId: number;
}

export class UpdatePictureDto {
    @IsOptional()
    @IsInt({ message: 'ID коворкинга должен быть целым числом' })
    @Min(0, { message: 'ID коворкинга должно быть положительным числом' })
    @Type(() => Number)
    @ApiProperty({ example: 1 })
    coworkingId?: number;

    @IsOptional()
    @IsString({ message: 'ссылка на изображение должна быть строкой' })
    @Matches(/^\/uploads\/.+\.(jpg|jpeg|png|gif)$/, {
        message: 'ссылка должна начинаться с /uploads/ и содержать корректное имя файла изображения',
    })
    @ApiProperty({ example: '/uploads/new-filename.jpg' })
    linkToPicture?: string;
}

export class PictureDto {
    @IsInt({ message: 'ID коворкинга должен быть целым числом' })
    @Min(0, { message: 'ID коворкинга должно быть положительным числом' })
    @Type(() => Number)
    @ApiProperty({ example: 1 })
    coworkingId: number;

    @IsString({ message: 'ссылка на изображение должна быть строкой' })
    @Matches(/^\/uploads\/.+\.(jpg|jpeg|png|gif)$/, {
        message: 'ссылка должна начинаться с /uploads/ и содержать корректное имя файла изображения',
    })
    @ApiProperty({ example: '/uploads/filename.jpg' })
    linkToPicture: string;
}

export class DeletePictureDto {}
