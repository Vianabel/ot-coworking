import { ApiProperty } from '@nestjs/swagger';
import {
  IsEnum,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
} from 'class-validator';
import { MediaType } from '@prisma/client';

export class CreateFeedbackMediaDto {
  @ApiProperty({ enum: MediaType })
  @IsEnum(MediaType)
  mediaType: MediaType;

  @ApiProperty()
  @IsString()
  @MaxLength(500)
  mediaUrl: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  thumbnailUrl?: string | null; // Разрешаем null

  @ApiProperty({ required: false })
  @IsOptional()
  feedbackId?: number;
}

export class ProcessedMediaDto {
  mediaType: MediaType;
  mediaUrl: string;
  thumbnailUrl?: string;
}

export class UpdateFeedbackMediaDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  mediaUrl?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  thumbnailUrl?: string;
}

export class FeedbackMediaDto {
  @ApiProperty()
  id: number;

  @ApiProperty({ enum: MediaType })
  mediaType: MediaType;

  @ApiProperty()
  mediaUrl: string;

  @ApiProperty({ required: false })
  thumbnailUrl?: string;
}

export class FeedbackWithMediaDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  feedbackText: string;

  @ApiProperty()
  rating: number;

  @ApiProperty()
  dateOfFeedback: Date;

  @ApiProperty()
  userId: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  likes: number;

  @ApiProperty()
  dislikes: number;

  @ApiProperty({ type: [FeedbackMediaDto] })
  media: FeedbackMediaDto[];
}
