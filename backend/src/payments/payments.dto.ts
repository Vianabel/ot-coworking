import {IsDate, IsNumber, IsString} from 'class-validator';
import {Type} from "class-transformer";

export class CreatePaymentDto {
    @IsNumber()
    coworkingId: number

    @IsDate()
    @Type(() => Date)
    dateOfRent: Date

    @IsDate()
    @Type(() => Date)
    timeStart: Date

    @IsDate()
    @Type(() => Date)
    timeEnd: Date
}

export class CancelPaymentDto {
    @IsString()
    paymentId: string
}
