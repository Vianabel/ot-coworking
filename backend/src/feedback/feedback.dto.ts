import {
    IsString,
    IsInt,
    MaxLength,
    MinLength,
    Min,
    Max,
    IsNotEmpty
} from 'class-validator';
import { ApiProperty } from "@nestjs/swagger";

export class FeedbackDto {
    @IsString({ message: 'текст отзыва должен быть строкой' })
    @IsNotEmpty({ message: 'текст отзыва не должен быть пустым или состоять только из пробелов' })
    @MinLength(5, { message: 'текст отзыва должен содержать минимум 5 символов' })
    @MaxLength(500, { message: 'текст отзыва не должен превышать 500 символов' })
    @ApiProperty({ example: 'Great coworking' })
    feedbackText: string;

    @IsInt({ message: 'рейтинг должен быть целым числом' })
    @Min(1, { message: 'рейтинг не может быть меньше 1' })
    @Max(5, { message: 'рейтинг не может быть больше 5' })
    @ApiProperty({ example: 5 })
    rating: number;
}
