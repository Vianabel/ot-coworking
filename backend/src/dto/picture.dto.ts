import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsOptional, Min } from 'class-validator';
import { Type } from 'class-transformer';

// DTO для создания картинки (используется в репозитории)
export class CreatePictureDto {
  @IsInt({ message: 'ID коворкинга должен быть целым числом' })
  @Min(0, { message: 'ID коворкинга должно быть положительным числом' })
  @Type(() => Number)
  @ApiProperty({ type: Number, example: 1 })
  coworkingId: number;

  @ApiProperty({ example: 'https://s3.example.com/image.jpg' })
  linkToPicture: string;
}

// DTO для загрузки картинки (используется в контроллере - БЕЗ поля image)
export class UploadPictureDto {
  @IsInt({ message: 'ID коворкинга должен быть целым числом' })
  @Min(0, { message: 'ID коворкинга должно быть положительным числом' })
  @Type(() => Number)
  @ApiProperty({ type: Number, example: 1 })
  coworkingId: number;
}

// DTO для обновления картинки (используется в репозитории)
export class UpdatePictureDto {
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

// DTO для загрузки при обновлении (используется в контроллере - БЕЗ поля image)
export class UpdatePictureWithFileDto {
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
