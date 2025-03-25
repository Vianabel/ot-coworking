import {IsBoolean, IsDate, IsNumber, IsString} from "class-validator";
import {Type} from "class-transformer";

export class CoworkingDto{
    @IsString()
    name:string

    @IsNumber()
    capacity:number

    @IsDate()
    @Type(() => Date)
    openingTime: Date

    @IsDate()
    @Type(() => Date)
    closingTime: Date

    @IsString()
    description:string

    @IsDate()
    @Type(() => Date)
    dateWhenOpen:Date

    @IsBoolean()
    status:boolean

    @IsNumber()
    locationId:number

    @IsNumber()
    categoryId:number
}
export class CreateCoworkingDto extends CoworkingDto{}

export class UpdateCoworkingDto extends CreateCoworkingDto{}