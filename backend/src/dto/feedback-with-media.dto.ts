import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { CreateFeedbackMediaDto } from './feedback-media.dto';

export class CreateFeedbackWithMediaDto {
  @ApiProperty()
  @IsString()
  @MaxLength(2000)
  feedbackText: string;

  @ApiProperty()
  @IsString()
  rating: string; // Оставляем как string

  @ApiProperty({ type: [CreateFeedbackMediaDto], required: false })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateFeedbackMediaDto)
  media?: CreateFeedbackMediaDto[];

  @ApiProperty({ required: false })
  @IsOptional()
  photos?: any[];

  @ApiProperty({ required: false })
  @IsOptional()
  video?: any;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  deletedMediaIds?: string;
}

export class UpdateFeedbackWithMediaDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  feedbackText?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  rating?: string; // Оставляем как string

  @ApiProperty({ type: [CreateFeedbackMediaDto], required: false })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateFeedbackMediaDto)
  media?: CreateFeedbackMediaDto[];

  @ApiProperty({ required: false })
  @IsOptional()
  photos?: any[];

  @ApiProperty({ required: false })
  @IsOptional()
  video?: any;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  deletedMediaIds?: string;
}
