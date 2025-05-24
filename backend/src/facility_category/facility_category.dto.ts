import {
    IsString,
    IsNotEmpty,
    MinLength,
    MaxLength,
} from 'class-validator';
import { ApiProperty } from "@nestjs/swagger";

export class FacilityCategoryDto {
    @IsString({ message: 'название категории должно быть строкой' })
    @IsNotEmpty({ message: 'название категории не должно быть пустым или состоять только из пробелов' })
    @MinLength(2, { message: 'название категории должно содержать минимум 2 символа' })
    @MaxLength(50, { message: 'название категории не должно превышать 50 символов' })
    @ApiProperty({ example: 'Table' })
    name: string;
}

export class CreateFacilityCategoryDto extends FacilityCategoryDto {}

export class UpdateFacilityCategoryDto extends FacilityCategoryDto {}
