export interface RevenueOverview {
    totalRevenue: number
    period: {
        startDate?: string
        endDate?: string
        period?: string
    }
}

export interface RevenueTrendItem {
    period: string
    revenue: number
    count: number
}

export interface AverageTicket {
    average: number
    totalBookings: number
}

export interface ProfitableDay {
    dayOfWeek: number
    dayName: string
    revenue: number
    bookings: number
}

export interface BookingStatus {
    status: string
    count: number
    percentage: number
}

export interface BookingConversion {
    totalBookings: number
    completedBookings: number
    conversionRate: number
}

export interface TopCoworking {
    id: number
    name: string
    totalRevenue: number
    bookingCount: number
    image: string | null
    city: string | null
}

export interface RentalCount {
    total: number
    byStatus: Array<{
        status: string
        count: number
    }>
}

export interface CoworkingOccupancy {
    coworkingId: number
    coworkingName: string
    occupancyRate: number
    totalHours: number
    bookedHours: number
}

export interface PeakHour {
    hour: number
    count: number
    percentage: number
}

export interface RentalDuration {
    averageMinutes: number
    averageHours: number
    minDuration: number
    maxDuration: number
}

export interface StatusBreakdown {
    total: number
    breakdown: Array<{
        status: string
        count: number
        percentage: number
    }>
}

export interface SeasonalityData {
    month: number
    monthName: string
    bookings: number
    revenue: number
}

export interface NewUsers {
    total: number
    dailyStats: Array<{
        date: string
        count: number
    }>
    growth: {
        current: number
        previous: number
        percentage: number
    }
}

export interface ActiveUsers {
    total: number
    minBookings: number
    activityLevels: {
        low: number
        medium: number
        high: number
    }
}

export interface TopUser {
    rank: number
    id: number
    name: string
    email: string
    totalBookings: number
    totalSpent: number
    firstBooking: string | null
    lastBooking: string | null
}

export interface UserConversion {
    totalRegistered: number
    convertedUsers: number
    conversionRate: number
    conversionWindow: number
    averageTimeToFirstBooking: number
}

export interface CoworkingStats {
    rank: number
    id: number
    name: string
    city: string
    category: string
    image: string | null
    totalBookings: number
    totalRevenue: number
    avgRating: number
    userFavorite: number
    status: boolean
}

export interface TimeOccupancyData {
    hour: number
    bookings: number
    percentage?: number
}

export interface RatingDistribution {
    rating: number
    count: number
    percentage: number
}

export interface RatingTrendItem {
    period: string
    avgRating: number
    count: number
}

export interface FeedbackSummary {
    totalReviews: number
    averageRating: number
    distribution: RatingDistribution[]
}

export interface TextAnalytics {
    topWords: Array<{
        word: string
        count: number
    }>
    sentiment: {
        positive: number
        neutral: number
        negative: number
    }
}

export const STATUS_LABELS: Record<string, string> = {
    pending_payment: "Ожидает",
    confirmed: "Подтверждено",
    completed: "Завершено",
    refunded: "Отменено",
    rejected: "Отклонено",
}

export const DAY_NAMES = ["Воскресенье", "Понедельник", "Вторник", "Среда", "Четверг", "Пятница", "Суббота"]

export const MONTH_NAMES = [
    "Январь",
    "Февраль",
    "Март",
    "Апрель",
    "Май",
    "Июнь",
    "Июль",
    "Август",
    "Сентябрь",
    "Октябрь",
    "Ноябрь",
    "Декабрь",
]

// Типы для запросов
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

