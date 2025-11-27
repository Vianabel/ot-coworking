import api from "./api"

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
}

// Финансовая статистика
export const fetchRevenueOverview = async (params: PeriodDto) => {
    const response = await api.get("/statistics/revenue/overview", { params })
    return response.data
}

export const fetchRevenueTrend = async (params: PeriodDto) => {
    const response = await api.get("/statistics/revenue/trend", { params })
    return response.data
}

export const fetchAverageTicket = async (params: PeriodDto) => {
    const response = await api.get("/statistics/revenue/average-ticket", { params })
    return response.data
}

export const fetchProfitableDays = async (params: PeriodDto) => {
    const response = await api.get("/statistics/revenue/profitable-days", { params })
    return response.data
}

export const fetchTopCoworkingsByRevenue = async (params: CoworkingStatsDto) => {
    const response = await api.get("/statistics/revenue/top-coworkings", { params })
    return response.data
}

export const fetchMonthlyRevenue = async () => {
    const response = await api.get("/statistics/revenue/monthly")
    return response.data
}

export const fetchBookingConversion = async (params: PeriodDto) => {
    const response = await api.get("/statistics/bookings/conversion", { params })
    return response.data
}

export const fetchFinancialSummary = async (params: PeriodDto) => {
    const response = await api.get("/statistics/financial/summary", { params })
    return response.data
}

// Статистика бронирований
export const fetchRentalCount = async (params: PeriodDto) => {
    const response = await api.get("/statistics/rentals/total", { params })
    return response.data
}

export const fetchCoworkingOccupancy = async (params: CoworkingStatsDto & { detailed?: boolean }) => {
    const response = await api.get("/statistics/rentals/occupancy", { params })
    return response.data
}

export const fetchPeakHours = async (params: PeriodDto & { coworkingId?: number; byHour?: boolean }) => {
    const response = await api.get("/statistics/rentals/peak-hours", { params })
    return response.data
}

export const fetchAverageRentalDuration = async (params: PeriodDto) => {
    const response = await api.get("/statistics/rentals/average-duration", { params })
    return response.data
}

export const fetchRentalStatusBreakdown = async (params: PeriodDto) => {
    const response = await api.get("/statistics/rentals/status-breakdown", { params })
    return response.data
}

export const fetchRentalSeasonality = async (params: PeriodDto) => {
    const response = await api.get("/statistics/rentals/seasonality", { params })
    return response.data
}

export const fetchRentalSummary = async (params: PeriodDto) => {
    const response = await api.get("/statistics/rentals/summary", { params })
    return response.data
}

export const fetchBookingStatusStats = async (params: PeriodDto) => {
    const response = await api.get("/statistics/bookings/status-ratio", { params })
    return response.data
}

// Статистика пользователей
export const fetchNewUsers = async (params: UserStatsDto) => {
    const response = await api.get("/statistics/users/new", { params })
    return response.data
}

export const fetchActiveUsers = async (params: UserStatsDto) => {
    const response = await api.get("/statistics/users/active", { params })
    return response.data
}

export const fetchTopUsersByBookings = async (params: UserStatsDto) => {
    const response = await api.get("/statistics/users/top", { params })
    return response.data
}

export const fetchUserConversion = async (params: UserStatsDto & { conversionWindow?: number }) => {
    const response = await api.get("/statistics/users/conversion", { params })
    return response.data
}

export const fetchUserSummary = async (params: UserStatsDto) => {
    const response = await api.get("/statistics/users/summary", { params })
    return response.data
}

// Статистика коворкингов
export const fetchCoworkingsByBookings = async (params: CoworkingStatsDto) => {
    const response = await api.get("/statistics/coworkings/by-bookings", { params })
    return response.data
}

export const fetchCoworkingsByRevenue = async (params: CoworkingStatsDto) => {
    const response = await api.get("/statistics/coworkings/by-revenue", { params })
    return response.data
}

export const fetchCoworkingsByRating = async (
    params: CoworkingStatsDto & { minReviews?: number; activeOnly?: boolean },
) => {
    const response = await api.get("/statistics/coworkings/by-rating", { params })
    return response.data
}

export const fetchCoworkingsByFavorites = async (params: CoworkingStatsDto) => {
    const response = await api.get("/statistics/coworkings/by-favorites", { params })
    return response.data
}

export const fetchTimeOccupancy = async (params: TimeOccupancyDto) => {
    const response = await api.get("/statistics/coworkings/time-occupancy", { params })
    return response.data
}

export const fetchCoworkingsSummary = async (params: PeriodDto) => {
    const response = await api.get("/statistics/coworkings/summary", { params })
    return response.data
}

export const fetchCoworkingDetailedStats = async (coworkingId: number, params: PeriodDto) => {
    const response = await api.get(`/statistics/coworkings/${coworkingId}/detailed`, { params })
    return response.data
}

// Статистика отзывов
export const fetchAverageRating = async (params: FeedbackStatsDto) => {
    const response = await api.get("/statistics/feedbacks/average-rating", { params })
    return response.data
}

export const fetchRatingTrend = async (params: FeedbackStatsDto) => {
    const response = await api.get("/statistics/feedbacks/rating-trend", { params })
    return response.data
}

export const fetchRatingDistribution = async (params: FeedbackStatsDto) => {
    const response = await api.get("/statistics/feedbacks/rating-distribution", { params })
    return response.data
}

export const fetchReviewsByCoworking = async (params: FeedbackStatsDto) => {
    const response = await api.get("/statistics/feedbacks/by-coworking", { params })
    return response.data
}

export const fetchTextAnalytics = async (params: FeedbackStatsDto & { topWords?: number }) => {
    const response = await api.get("/statistics/feedbacks/text-analytics", { params })
    return response.data
}

export const fetchFeedbackSummary = async (params: FeedbackStatsDto) => {
    const response = await api.get("/statistics/feedbacks/summary", { params })
    return response.data
}

export const fetchCoworkingFeedbackAnalysis = async (coworkingId: number, params: PeriodDto) => {
    const response = await api.get(`/statistics/feedbacks/coworking/${coworkingId}/analysis`, { params })
    return response.data
}
