import { IsInt, IsString, MaxLength, Min, Matches } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class PropertyDto {
  @IsString({ message: 'название свойства должно быть строкой' })
  @MaxLength(100, {
    message: 'название свойства не должно превышать 100 символов',
  })
  @Matches(/\S/, {
    message:
      'название свойства не должно быть пустым или состоять только из пробелов',
  })
  @ApiProperty({ example: 'length' })
  name: string;

  @IsString({ message: 'значение свойства должно быть строкой' })
  @MaxLength(100, {
    message: 'значение свойства не должно превышать 100 символов',
  })
  @Matches(/\S/, {
    message:
      'значение свойства не должно быть пустым или состоять только из пробелов',
  })
  @ApiProperty({ example: '10' })
  value: string;

  @IsInt({ message: 'ID типа удобства должен быть целым числом' })
  @Min(0, { message: 'ID типа удобства должно быть положительным числом' })
  @Type(() => Number)
  @ApiProperty({ example: 1 })
  facilityTypeId: number;
}

export class CreatePropertyDto extends PropertyDto {}

export class UpdatePropertyDto {
  @IsString({ message: 'название свойства должно быть строкой' })
  @MaxLength(100, {
    message: 'название свойства не должно превышать 100 символов',
  })
  @Matches(/\S/, {
    message:
      'название свойства не должно быть пустым или состоять только из пробелов',
  })
  @ApiProperty({ example: 'length' })
  name: string;

  @IsString({ message: 'значение свойства должно быть строкой' })
  @MaxLength(100, {
    message: 'значение свойства не должно превышать 100 символов',
  })
  @Matches(/\S/, {
    message:
      'значение свойства не должно быть пустым или состоять только из пробелов',
  })
  @ApiProperty({ example: '10' })
  value: string;
}
