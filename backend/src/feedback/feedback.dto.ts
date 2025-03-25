import { IsString, IsInt, MaxLength, Min, Max } from 'class-validator';

export class FeedbackDto {
    @IsInt()
    coworkingId: number;

    @IsString()
    @MaxLength(500)
    feedbackText: string;

    @IsInt()
    @Min(1)
    @Max(5)
    rating: number;
}
