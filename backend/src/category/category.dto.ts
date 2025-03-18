import {IsString} from "class-validator";

export class UpdateCategoryDto {
    @IsString()
    name: string;

    @IsString()
    newName: string;
}

export class CreateCategoryDto{
    @IsString()
    name: string;
}

export class DeleteCategoryDto{
    @IsString()
    name: string;
}