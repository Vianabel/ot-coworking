import {IsString} from "class-validator";

export class CategoryDto{
    @IsString()
    name: string;
}
export class UpdateCategoryDto extends CategoryDto{}

export class CreateCategoryDto extends CategoryDto{}

export class DeleteCategoryDto{}