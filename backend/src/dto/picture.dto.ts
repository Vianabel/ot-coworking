import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsOptional, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class CreatePictureDto {
  @Type(() => Number)
  @IsInt({ message: 'ID коворкинга должен быть целым числом' })
  @Min(0, { message: 'ID коворкинга должно быть положительным числом' })
  @Type(() => Number)
  @ApiProperty({ type: Number, example: 1 })
  coworkingId: number;

  @ApiProperty({ example: 'https://s3.example.com/image.jpg' })
  linkToPicture: string;
}

export class UploadPictureDto {
  @Type(() => Number)
  @IsInt({ message: 'ID коворкинга должен быть целым числом' })
  @Min(0, { message: 'ID коворкинга должно быть положительным числом' })
  @ApiProperty({ type: Number, example: 1 })
  coworkingId: number;
}

export class UpdatePictureDto {
  @Type(() => Number)
  @IsOptional()
  @IsInt({ message: 'ID коворкинга должен быть целым числом' })
  @Min(0, { message: 'ID коворкинга должно быть положительным числом' })
  @Type(() => Number)
  @ApiProperty({ example: 1 })
  coworkingId?: number;

  @IsOptional()
  @ApiProperty({ example: 'https://s3.example.com/image.jpg' })
  linkToPicture?: string;
}

export class UpdatePictureWithFileDto {
  @Type(() => Number)
  @IsOptional()
  @IsInt({ message: 'ID коворкинга должен быть целым числом' })
  @Min(0, { message: 'ID коворкинга должно быть положительным числом' })
  @Type(() => Number)
  @ApiProperty({ example: 1 })
  coworkingId?: number;
}

export class DeletePictureDto {
  @IsInt()
  @IsNotEmpty()
  @ApiProperty({ example: 1, description: 'ID картинки' })
  id: number;
}
