import {IsDate, IsNumber, IsString} from 'class-validator';
import {Type} from "class-transformer";
import {ApiProperty} from "@nestjs/swagger";

export class CreatePaymentDto {
    @IsDate()
    @Type(() => Date)
    @ApiProperty({example:'2025-03-25T00:00:00.000Z'})
    dateOfRent: Date

    @IsDate()
    @Type(() => Date)
    @ApiProperty({example:'2025-03-25T08:00:00.000Z'})
    timeStart: Date

    @IsDate()
    @Type(() => Date)
    @ApiProperty({example:'2025-03-25T10:00:00.000Z'})
    timeEnd: Date
}