import { IsNumber, IsString } from 'class-validator';
import {ApiProperty} from "@nestjs/swagger";

export class PropertyDto {
    @IsString()
    @ApiProperty({example:'length'})
    name: string;

    @IsString()
    @ApiProperty({example:'10'})
    value: string;

    @IsNumber()
    @ApiProperty({example:1})
    facilityTypeId: number;
}

export class CreatePropertyDto extends PropertyDto {}

export class UpdatePropertyDto {//TODO:возможно стоит наследоваться от PropertyDto для всех полей
    @IsString()
    @ApiProperty({example:'length'})
    name: string;

    @IsString()
    @ApiProperty({example:'10'})
    value: string;
}
