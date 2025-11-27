"use client"

import { Link } from "react-router-dom";
import type React from "react"
import { useState, useEffect } from "react"
import { Container, Typography, Box, Button, Chip } from "@mui/material"
import ArrowBackIcon from "@mui/icons-material/ArrowBack"
import StarIcon from "@mui/icons-material/Star"
import RateReviewIcon from "@mui/icons-material/RateReview"
import TrendingUpIcon from "@mui/icons-material/TrendingUp"
import TextFieldsIcon from "@mui/icons-material/TextFields"
import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer,
    BarChart,
    Bar,
    PieChart,
    Pie,
    Cell,
} from "recharts"
import KPICard from "../../../components/statistics/KPICard"
import ChartCard from "../../../components/statistics/ChartCard"
import DateRangeFilter from "../../../components/statistics/DateRangeFilter"
import TopList from "../../../components/statistics/TopList"
import {
    fetchAverageRating,
    fetchRatingTrend,
    fetchRatingDistribution,
    fetchReviewsByCoworking,
    fetchTextAnalytics,
    fetchFeedbackSummary,
} from "../../../api/statistics"

import {FeedbackStatsDto, TextAnalyticsDto} from "types/statistics"


const RATING_COLORS = ["#f44336", "#ff9800", "#ffeb3b", "#8bc34a", "#4caf50"]

const FeedbackStatisticsPage: React.FC = () => {
    const [loading, setLoading] = useState(false)

    // Состояния для данных
    const [averageRating, setAverageRating] = useState<any>(null)
    const [ratingTrend, setRatingTrend] = useState<any[]>([])
    const [distribution, setDistribution] = useState<any[]>([])
    const [reviewsByCoworking, setReviewsByCoworking] = useState<any[]>([])
    const [textAnalytics, setTextAnalytics] = useState<any>(null)
    const [summary, setSummary] = useState<any>(null)

    const [startDate, setStartDate] = useState(() => {
        const d = new Date()
        d.setMonth(d.getMonth() - 6)
        return d.toISOString().split("T")[0]
    })
    const [endDate, setEndDate] = useState(() => new Date().toISOString().split("T")[0])
    const [period, setPeriod] = useState("month")

    // Функция загрузки данных
    const loadData = async () => {
        setLoading(true)
        try {
            const params: FeedbackStatsDto = {
                startDate,
                endDate,
                period: period as "day" | "week" | "month" | "quarter"
            }

            const textAnalyticsParams: TextAnalyticsDto = {
                ...params,
                topWords: 20,
                minWordLength: 3,
                excludeStopWords: true
            }

            // Параллельная загрузка всех данных
            const [
                averageRatingData,
                ratingTrendData,
                distributionData,
                reviewsByCoworkingData,
                textAnalyticsData,
                summaryData
            ] = await Promise.all([
                fetchAverageRating(params),
                fetchRatingTrend(params),
                fetchRatingDistribution(params),
                fetchReviewsByCoworking(params),
                fetchTextAnalytics(textAnalyticsParams),
                fetchFeedbackSummary(params)
            ])

            // Обновление состояний
            setAverageRating(averageRatingData)
            setRatingTrend(transformRatingTrendData(ratingTrendData))
            setDistribution(transformDistributionData(distributionData))
            setReviewsByCoworking(reviewsByCoworkingData)
            setTextAnalytics(textAnalyticsData)
            setSummary(summaryData)

        } catch (error) {
            console.error("Ошибка загрузки данных:", error)
            // Можно добавить уведомление об ошибке
        } finally {
            setLoading(false)
        }
    }

    // Преобразование данных тренда рейтинга
    const transformRatingTrendData = (data: any[]) => {
        return data.map((item: any) => ({
            period: formatPeriod(item.period),
            avgRating: item.average,
            count: item.total || item.count || 0
        }))
    }

    // Форматирование периода для отображения
    const formatPeriod = (period: string) => {
        if (period.includes('-W')) {
            // Формат недели: 2024-W12 -> W12
            return `W${period.split('-W')[1]}`
        } else if (period.includes('-')) {
            // Формат месяца: 2024-03 -> Мар
            const [year, month] = period.split('-')
            const monthNames = ["Янв", "Фев", "Мар", "Апр", "Май", "Июн", "Июл", "Авг", "Сен", "Окт", "Ноя", "Дек"]
            return monthNames[parseInt(month) - 1] || month
        }
        return period
    }

    // Преобразование данных распределения оценок
    const transformDistributionData = (data: any[]) => {
        return data.map((item: any) => ({
            rating: item.rating,
            ratingLabel: `${item.rating} ⭐`,
            count: item.count,
            percentage: item.percentage
        }))
    }

    // Загрузка данных при монтировании
    useEffect(() => {
        loadData()
    }, [])

    const handleApplyFilter = () => {
        loadData()
    }

    const handleResetFilter = () => {
        const d = new Date()
        d.setMonth(d.getMonth() - 6)
        setStartDate(d.toISOString().split("T")[0])
        setEndDate(new Date().toISOString().split("T")[0])
        setPeriod("month")
    }

    // Расчет данных для тональности отзывов
    const getSentimentData = () => {
        if (!textAnalytics?.ratingAnalysis) {
            return [
                { name: "Позитивные", value: 0, color: "#4caf50" },
                { name: "Нейтральные", value: 0, color: "#ff9800" },
                { name: "Негативные", value: 0, color: "#f44336" },
            ]
        }

        const ratingAnalysis = textAnalytics.ratingAnalysis
        let positive = 0
        let neutral = 0
        let negative = 0

        ratingAnalysis.forEach((analysis: any) => {
            if (analysis.rating >= 4) {
                positive += analysis.count
            } else if (analysis.rating === 3) {
                neutral += analysis.count
            } else {
                negative += analysis.count
            }
        })

        const total = positive + neutral + negative
        return [
            {
                name: "Позитивные",
                value: total > 0 ? Math.round((positive / total) * 100) : 0,
                color: "#4caf50"
            },
            {
                name: "Нейтральные",
                value: total > 0 ? Math.round((neutral / total) * 100) : 0,
                color: "#ff9800"
            },
            {
                name: "Негативные",
                value: total > 0 ? Math.round((negative / total) * 100) : 0,
                color: "#f44336"
            },
        ]
    }

    const sentimentData = getSentimentData()

    return (
        <Container maxWidth="xl" sx={{ mt: 4, mb: 4 }}>
            <Box sx={{ mb: 3 }}>
                <Link to="/admin/statistics" style={{ textDecoration: "none" }}>
                    <Button
                        startIcon={<ArrowBackIcon />}
                        variant="outlined"
                        sx={{ mb: 2 }}
                    >
                        Назад
                    </Button>
                </Link>
                <Typography variant="h4" fontWeight={700}>
                    ⭐ Статистика отзывов
                </Typography>
            </Box>

            <DateRangeFilter
                startDate={startDate}
                endDate={endDate}
                period={period}
                onStartDateChange={setStartDate}
                onEndDateChange={setEndDate}
                onPeriodChange={setPeriod}
                onApply={handleApplyFilter}
                onReset={handleResetFilter}
            />

            {/* KPI Cards */}
            <div
                style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '16px',
                    justifyContent: 'space-between',
                    marginBottom: '62px'
                }}
            >
                {/* Средний рейтинг */}
                <div style={{ flex: '1', minWidth: '200px' }}>
                    <KPICard
                        title="Средний рейтинг"
                        value={`${averageRating?.averageRating?.toFixed(2) || '0.00'} ⭐`}
                        subtitle={`${averageRating?.totalReviews || 0} отзывов`}
                        icon={<StarIcon />}
                        color="#ff9800"
                        loading={loading}
                    />
                </div>

                {/* Всего отзывов */}
                <div style={{ flex: '1', minWidth: '200px' }}>
                    <KPICard
                        title="Всего отзывов"
                        value={averageRating?.totalReviews || 0}
                        icon={<RateReviewIcon />}
                        color="#2196f3"
                        loading={loading}
                    />
                </div>

                {/* Позитивных */}
                <div style={{ flex: '1', minWidth: '200px' }}>
                    <KPICard
                        title="Позитивных"
                        value={`${sentimentData[0]?.value || 0}%`}
                        subtitle="из всех отзывов"
                        icon={<TrendingUpIcon />}
                        color="#4caf50"
                        loading={loading}
                    />
                </div>

                {/* Уникальных слов */}
                <div style={{ flex: '1', minWidth: '200px' }}>
                    <KPICard
                        title="Уникальных слов"
                        value={textAnalytics?.uniqueWords || 0}
                        subtitle="в анализе"
                        icon={<TextFieldsIcon />}
                        color="#9c27b0"
                        loading={loading}
                    />
                </div>
            </div>

            {/* Charts Row 1 */}
            <div
                style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '24px',
                    marginBottom: '62px'
                }}
            >
                {/* Левая колонка: Динамика рейтинга */}
                <div style={{
                    flex: '2',
                    minWidth: '500px',
                    minHeight: '400px'
                }}>
                    <ChartCard
                        title="Динамика рейтинга"
                        subtitle="Средний рейтинг по периодам"
                        loading={loading}
                        height={350}
                    >
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={ratingTrend}>
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis dataKey="period" />
                                <YAxis domain={[0, 5]} />
                                <Tooltip />
                                <Legend />
                                <Line
                                    type="monotone"
                                    dataKey="avgRating"
                                    name="Средний рейтинг"
                                    stroke="#ff9800"
                                    strokeWidth={3}
                                    dot={{ fill: "#ff9800", strokeWidth: 2, r: 4 }}
                                    activeDot={{ r: 8 }}
                                />
                                <Line
                                    type="monotone"
                                    dataKey="count"
                                    name="Количество отзывов"
                                    stroke="#2196f3"
                                    strokeWidth={2}
                                    dot={{ fill: "#2196f3", strokeWidth: 2, r: 3 }}
                                />
                            </LineChart>
                        </ResponsiveContainer>
                    </ChartCard>
                </div>

                {/* Правая колонка: Распределение оценок */}
                <div style={{
                    flex: '1',
                    minWidth: '300px',
                    minHeight: '400px'
                }}>
                    <ChartCard
                        title="Распределение оценок"
                        subtitle="По рейтингу"
                        loading={loading}
                        height={350}
                    >
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={distribution}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={60}
                                    outerRadius={100}
                                    paddingAngle={5}
                                    dataKey="count"
                                    nameKey="ratingLabel"
                                    label={(entry: any) =>
                                        `${entry.ratingLabel}: ${entry.percentage?.toFixed(0) || 0}%`
                                    }
                                >
                                    {distribution.map((entry, index) => (
                                        <Cell
                                            key={`cell-${index}`}
                                            fill={RATING_COLORS[entry.rating - 1] || "#9e9e9e"}
                                        />
                                    ))}
                                </Pie>
                                <Tooltip />
                            </PieChart>
                        </ResponsiveContainer>
                    </ChartCard>
                </div>
            </div>

            {/* Charts Row 2 */}
            <div
                style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '24px',
                    marginBottom: '62px'
                }}
            >
                {/* Левая колонка: Распределение по оценкам */}
                <div style={{
                    flex: '1',
                    minWidth: '400px',
                    minHeight: '350px'
                }}>
                    <ChartCard
                        title="Распределение по оценкам"
                        subtitle="Количество отзывов"
                        loading={loading}
                        height={300}
                    >
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={distribution}>
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis dataKey="ratingLabel" />
                                <YAxis />
                                <Tooltip />
                                <Bar dataKey="count" name="Отзывов">
                                    {distribution.map((entry, index) => (
                                        <Cell
                                            key={`cell-${index}`}
                                            fill={RATING_COLORS[entry.rating - 1] || "#9e9e9e"}
                                        />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </ChartCard>
                </div>

                {/* Правая колонка: Тональность отзывов */}
                <div style={{
                    flex: '1',
                    minWidth: '400px',
                    minHeight: '350px'
                }}>
                    <ChartCard
                        title="Тональность отзывов"
                        subtitle="Анализ настроения"
                        loading={loading}
                        height={300}
                    >
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={sentimentData}
                                    cx="50%"
                                    cy="50%"
                                    outerRadius={100}
                                    paddingAngle={5}
                                    dataKey="value"
                                    nameKey="name"
                                    label={(entry: any) => `${entry.name}: ${entry.value}%`}
                                >
                                    {sentimentData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={entry.color} />
                                    ))}
                                </Pie>
                                <Tooltip />
                                <Legend />
                            </PieChart>
                        </ResponsiveContainer>
                    </ChartCard>
                </div>
            </div>

            {/* Bottom Row */}
            <div
                style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '24px'
                }}
            >
                {/* Левая колонка: Топ коворкингов по отзывам */}
                <div style={{
                    flex: '1',
                    minWidth: '400px',
                    minHeight: '400px',
                    marginBottom: '62px'
                }}>
                    <TopList
                        title="Топ коворкингов по отзывам"
                        loading={loading}
                        items={reviewsByCoworking.map((cw, index) => ({
                            rank: index + 1,
                            name: cw.name,
                            value: cw.totalReviews,
                            subtitle: `⭐ ${cw.averageRating?.toFixed(1) || '0.0'}`,
                        }))}
                        valueLabel="отзывов"
                    />
                </div>

                {/* Правая колонка: Частые слова в отзывах */}
                <div style={{
                    flex: '1',
                    minWidth: '400px',
                    minHeight: '400px',
                    marginBottom: '62px'
                }}>
                    <ChartCard
                        title="Частые слова в отзывах"
                        subtitle="Топ слов"
                        loading={loading}
                        height={350}
                    >
                        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, p: 2 }}>
                            {textAnalytics?.topWords?.map((word: any, index: number) => (
                                <Chip
                                    key={index}
                                    label={`${word.word} (${word.count})`}
                                    size="medium"
                                    sx={{
                                        fontSize: Math.max(12, Math.min(18, 10 + word.count / 20)),
                                        bgcolor: index < 5 ? "#2196f315" : "default",
                                        fontWeight: index < 5 ? 600 : 400,
                                    }}
                                />
                            )) || (
                                <Typography variant="body2" color="text.secondary">
                                    Нет данных о словах
                                </Typography>
                            )}
                        </Box>
                    </ChartCard>
                </div>
            </div>
        </Container>
    )
}

export default FeedbackStatisticsPage