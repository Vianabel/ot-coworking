export interface PeriodDto {
    startDate?: string
    endDate?: string
    period?: "day" | "week" | "month" | "quarter" | "year"
}

export interface CoworkingStatsDto extends PeriodDto {
    coworkingId?: number
    limit?: number
    sort?: "asc" | "desc"
}

export interface UserStatsDto extends PeriodDto {
    limit?: number
    minBookings?: number
    detailed?: boolean
}

export interface FeedbackStatsDto extends PeriodDto {
    coworkingId?: number
    limit?: number
}

export interface TimeOccupancyDto extends PeriodDto {
    coworkingId?: number
    asPercentage?: boolean
    byHour?: boolean
}

export interface TextAnalyticsDto extends PeriodDto {
    topWords: number;
    minWordLength: number;
    excludeStopWords: boolean;
}

export interface UserConversionDto extends PeriodDto {
    conversionWindow: number;
}

export interface CoworkingRatingDto extends PeriodDto {
    coworkingId?: number
    minReviews?: number
    limit?: number
    activeOnly?: boolean
}

export interface RawDataExportDto extends PeriodDto {
    userId?: string
    coworkingId?: number
    dataType?: "rentals" | "payments" | "all"
    completedOnly?: boolean
}

