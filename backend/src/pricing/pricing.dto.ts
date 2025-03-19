import {IsNumber, IsString} from "class-validator";

export class PricingDto{
    @IsNumber()
    coworkingId:number

    @IsString()
    rate:string

    @IsNumber()
    price:number
}

export class CreatePricingDto extends PricingDto{}

export class UpdatePricingDto extends PricingDto{}