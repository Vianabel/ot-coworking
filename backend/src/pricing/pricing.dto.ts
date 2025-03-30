import {IsNumber, IsString} from "class-validator";
import {ApiProperty} from "@nestjs/swagger";

export class PricingDto{
    @IsNumber()
    @ApiProperty({example:1})
    coworkingId:number

    @IsString()
    @ApiProperty({example:'daily'})
    rate:string

    @IsNumber()
    @ApiProperty({example:10})
    price:number
}

export class CreatePricingDto extends PricingDto{}

export class UpdatePricingDto extends PricingDto{}