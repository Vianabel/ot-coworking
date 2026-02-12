import { IsBoolean } from 'class-validator';

export class SetAutoAddDto {
  @IsBoolean()
  enabled: boolean;
}
