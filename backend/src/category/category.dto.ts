import {IsString} from "class-validator";
import {ApiProperty} from "@nestjs/swagger";

export class CategoryDto{
    @IsString()
    @ApiProperty({example:'Private room'})
    name: string;
}
export class UpdateCategoryDto extends CategoryDto{}

export class CreateCategoryDto extends CategoryDto{}

export class DeleteCategoryDto{}