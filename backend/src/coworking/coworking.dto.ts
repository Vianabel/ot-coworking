import {IsBoolean, IsDate, IsNumber, IsString} from "class-validator";
import {Type} from "class-transformer";

export class CreateCoworkingDto{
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

    @IsString()
    adminId:string
}

export class UpdateCoworkingDto{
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

    @IsString()
    adminId:string
}