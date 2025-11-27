"use client"

import type React from "react"
import { useState } from "react"
import { Container, Typography, Box, Grid, Button, Chip } from "@mui/material"
import Link from "next/link"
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

const RATING_COLORS = ["#f44336", "#ff9800", "#ffeb3b", "#8bc34a", "#4caf50"]

// Демо данные
const DEMO_RATING_TREND = [
    { period: "Янв", avgRating: 4.2, count: 45 },
    { period: "Фев", avgRating: 4.3, count: 52 },
    { period: "Мар", avgRating: 4.4, count: 61 },
    { period: "Апр", avgRating: 4.5, count: 68 },
    { period: "Май", avgRating: 4.6, count: 75 },
    { period: "Июн", avgRating: 4.5, count: 70 },
]

const DEMO_DISTRIBUTION = [
    { rating: 1, ratingLabel: "1 ⭐", count: 8, percentage: 2.2 },
    { rating: 2, ratingLabel: "2 ⭐", count: 15, percentage: 4.0 },
    { rating: 3, ratingLabel: "3 ⭐", count: 42, percentage: 11.4 },
    { rating: 4, ratingLabel: "4 ⭐", count: 125, percentage: 33.8 },
    { rating: 5, ratingLabel: "5 ⭐", count: 180, percentage: 48.6 },
]

const DEMO_REVIEWS_BY_COWORKING = [
    { id: 1, name: "Коворкинг Центр", count: 89, avgRating: 4.8 },
    { id: 2, name: "WorkSpace Pro", count: 72, avgRating: 4.6 },
    { id: 3, name: "Creative Hub", count: 65, avgRating: 4.5 },
    { id: 4, name: "Business Loft", count: 54, avgRating: 4.3 },
    { id: 5, name: "Open Office", count: 48, avgRating: 4.2 },
]

const DEMO_TOP_WORDS = [
    { word: "удобно", count: 145 },
    { word: "чисто", count: 128 },
    { word: "быстро", count: 112 },
    { word: "уютно", count: 98 },
    { word: "тихо", count: 87 },
    { word: "хорошо", count: 82 },
    { word: "комфортно", count: 76 },
    { word: "рекомендую", count: 71 },
    { word: "отлично", count: 65 },
    { word: "приятно", count: 58 },
]

const FeedbackStatisticsPage: React.FC = () => {
    const [loading, setLoading] = useState(false)

    const [startDate, setStartDate] = useState(() => {
        const d = new Date()
        d.setMonth(d.getMonth() - 6)
        return d.toISOString().split("T")[0]
    })
    const [endDate, setEndDate] = useState(() => new Date().toISOString().split("T")[0])
    const [period, setPeriod] = useState("month")

    const averageRating = { average: 4.45, count: 370 }
    const ratingTrend = DEMO_RATING_TREND
    const distribution = DEMO_DISTRIBUTION
    const reviewsByCoworking = DEMO_REVIEWS_BY_COWORKING
    const textAnalytics = { topWords: DEMO_TOP_WORDS, sentiment: { positive: 72, neutral: 21, negative: 7 } }
    const summary = { totalReviews: 370, averageRating: 4.45 }

    const handleApplyFilter = () => {
        setLoading(true)
        setTimeout(() => setLoading(false), 500)
    }

    const handleResetFilter = () => {
        const d = new Date()
        d.setMonth(d.getMonth() - 6)
        setStartDate(d.toISOString().split("T")[0])
        setEndDate(new Date().toISOString().split("T")[0])
        setPeriod("month")
    }

    const sentimentData = [
        { name: "Позитивные", value: textAnalytics.sentiment.positive, color: "#4caf50" },
        { name: "Нейтральные", value: textAnalytics.sentiment.neutral, color: "#ff9800" },
        { name: "Негативные", value: textAnalytics.sentiment.negative, color: "#f44336" },
    ]

    return (
        <Container maxWidth="xl" sx={{ mt: 4, mb: 4 }}>
            <Box sx={{ mb: 3 }}>
                <Link href="/" passHref>
                    <Button startIcon={<ArrowBackIcon />} variant="outlined" sx={{ mb: 2 }}>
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

            <Grid container spacing={3} sx={{ mb: 4 }}>
                <Grid item xs={12} sm={6} md={3}>
                    <KPICard
                        title="Средний рейтинг"
                        value={`${averageRating.average.toFixed(2)} ⭐`}
                        icon={<StarIcon />}
                        color="#ff9800"
                        loading={loading}
                    />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <KPICard
                        title="Всего отзывов"
                        value={summary.totalReviews}
                        icon={<RateReviewIcon />}
                        color="#2196f3"
                        loading={loading}
                    />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <KPICard
                        title="Позитивных"
                        value={`${textAnalytics.sentiment.positive}%`}
                        subtitle="из всех отзывов"
                        icon={<TrendingUpIcon />}
                        color="#4caf50"
                        loading={loading}
                    />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <KPICard
                        title="Уникальных слов"
                        value={textAnalytics.topWords.length}
                        subtitle="в анализе"
                        icon={<TextFieldsIcon />}
                        color="#9c27b0"
                        loading={loading}
                    />
                </Grid>
            </Grid>

            <Grid container spacing={3} sx={{ mb: 4 }}>
                <Grid item xs={12} md={8}>
                    <ChartCard title="Динамика рейтинга" subtitle="Средний рейтинг по периодам" loading={loading} height={350}>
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
                </Grid>
                <Grid item xs={12} md={4}>
                    <ChartCard title="Распределение оценок" subtitle="По рейтингу" loading={loading} height={350}>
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
                                    label={({ ratingLabel, percentage }) => `${ratingLabel}: ${percentage?.toFixed(0)}%`}
                                >
                                    {distribution.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={RATING_COLORS[entry.rating - 1] || "#9e9e9e"} />
                                    ))}
                                </Pie>
                                <Tooltip />
                            </PieChart>
                        </ResponsiveContainer>
                    </ChartCard>
                </Grid>
            </Grid>

            <Grid container spacing={3} sx={{ mb: 4 }}>
                <Grid item xs={12} md={6}>
                    <ChartCard title="Распределение по оценкам" subtitle="Количество отзывов" loading={loading} height={300}>
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={distribution}>
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis dataKey="ratingLabel" />
                                <YAxis />
                                <Tooltip />
                                <Bar dataKey="count" name="Отзывов">
                                    {distribution.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={RATING_COLORS[entry.rating - 1] || "#9e9e9e"} />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </ChartCard>
                </Grid>
                <Grid item xs={12} md={6}>
                    <ChartCard title="Тональность отзывов" subtitle="Анализ настроения" loading={loading} height={300}>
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
                                    label={({ name, value }) => `${name}: ${value}%`}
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
                </Grid>
            </Grid>

            <Grid container spacing={3}>
                <Grid item xs={12} md={6}>
                    <TopList
                        title="Топ коворкингов по отзывам"
                        loading={loading}
                        items={reviewsByCoworking.map((cw, index) => ({
                            rank: index + 1,
                            name: cw.name,
                            value: cw.count,
                            subtitle: `⭐ ${cw.avgRating.toFixed(1)}`,
                        }))}
                        valueLabel="отзывов"
                    />
                </Grid>
                <Grid item xs={12} md={6}>
                    <ChartCard title="Частые слова в отзывах" subtitle="Топ слов" loading={loading} height={350}>
                        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, p: 2 }}>
                            {textAnalytics.topWords.map((word: any, index: number) => (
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
                            ))}
                        </Box>
                    </ChartCard>
                </Grid>
            </Grid>
        </Container>
    )
}

export default FeedbackStatisticsPage
