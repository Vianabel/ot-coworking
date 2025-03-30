import {IsBoolean, IsDate, IsNumber, IsString} from "class-validator";
import {Type} from "class-transformer";
import {ApiProperty} from "@nestjs/swagger";

export class CoworkingDto{
    @IsString()
    @ApiProperty({example:'Pinky room'})
    name:string

    @IsNumber()
    @ApiProperty({example:20})
    capacity:number

    @IsDate()
    @Type(() => Date)
    @ApiProperty({example:'2025-03-25T08:00:00.000Z'})
    openingTime: Date

    @IsDate()
    @Type(() => Date)
    @ApiProperty({example:'2025-03-25T20:00:00.000Z'})
    closingTime: Date

    @IsString()
    @ApiProperty({example:'Big pink room'})
    description:string

    @IsDate()
    @Type(() => Date)
    @ApiProperty({example:'2025-01-01T00:00:00.000Z'})
    dateWhenOpen:Date

    @IsBoolean()
    @ApiProperty({example:1})
    status:boolean

    @IsNumber()
    @ApiProperty({example:1})
    locationId:number

    @IsNumber()
    @ApiProperty({example:1})
    categoryId:number
}
export class CreateCoworkingDto extends CoworkingDto{}

export class UpdateCoworkingDto extends CoworkingDto{}