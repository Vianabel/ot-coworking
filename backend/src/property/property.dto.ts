import { IsNumber, IsString } from 'class-validator';

export class PropertyDto {
    @IsString()
    name: string;

    @IsString()
    value: string;

    @IsNumber()
    facilityTypeId: number;
}

export class CreatePropertyDto extends PropertyDto {}

export class UpdatePropertyDto {//TODO:возможно стоит наследоваться от PropertyDto для всех полей
    @IsString()
    name: string;

    @IsString()
    value: string;
}
