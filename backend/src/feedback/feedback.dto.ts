import { IsString, IsInt, MaxLength, Min, Max } from 'class-validator';
import {ApiProperty} from "@nestjs/swagger";

export class FeedbackDto {
    @IsString()
    @MaxLength(500)
    @ApiProperty({example:'Great coworking'})
    feedbackText: string;

    @IsInt()
    @Min(1)
    @Max(5)
    @ApiProperty({example:5})
    rating: number;
}
