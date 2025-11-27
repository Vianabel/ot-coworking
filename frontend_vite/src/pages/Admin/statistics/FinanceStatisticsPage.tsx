"use client"

import type React from "react"
import { useEffect, useState, useCallback } from "react"
import { Container, Typography, Box, Grid, Button } from "@mui/material"
import Link from "next/link"
import ArrowBackIcon from "@mui/icons-material/ArrowBack"
import AttachMoneyIcon from "@mui/icons-material/AttachMoney"
import ReceiptIcon from "@mui/icons-material/Receipt"
import TrendingUpIcon from "@mui/icons-material/TrendingUp"
import CalendarTodayIcon from "@mui/icons-material/CalendarToday"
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
    fetchRevenueOverview,
    fetchRevenueTrend,
    fetchAverageTicket,
    fetchProfitableDays,
    fetchTopCoworkingsByRevenue,
    fetchBookingStatusStats,
    fetchBookingConversion,
} from "../../../api/statistics"
import { DAY_NAMES, STATUS_LABELS } from "../../../types/statistics"

const COLORS = ["#4caf50", "#2196f3", "#ff9800", "#f44336", "#9c27b0"]

// Демо-данные для отображения без бэкенда
const DEMO_REVENUE_TREND = [
    { period: "Янв", revenue: 125000, count: 45 },
    { period: "Фев", revenue: 148000, count: 52 },
    { period: "Мар", revenue: 167000, count: 61 },
    { period: "Апр", revenue: 189000, count: 68 },
    { period: "Май", revenue: 212000, count: 75 },
    { period: "Июн", revenue: 198000, count: 70 },
]

const DEMO_BOOKING_STATUS = [
    { status: "completed", statusName: "Завершено", count: 245, percentage: 65 },
    { status: "pending", statusName: "Ожидает", count: 78, percentage: 21 },
    { status: "cancelled", statusName: "Отменено", count: 52, percentage: 14 },
]

const DEMO_PROFITABLE_DAYS = [
    { dayOfWeek: 1, dayName: "Понедельник", revenue: 45000 },
    { dayOfWeek: 2, dayName: "Вторник", revenue: 52000 },
    { dayOfWeek: 3, dayName: "Среда", revenue: 61000 },
    { dayOfWeek: 4, dayName: "Четверг", revenue: 58000 },
    { dayOfWeek: 5, dayName: "Пятница", revenue: 72000 },
    { dayOfWeek: 6, dayName: "Суббота", revenue: 48000 },
    { dayOfWeek: 0, dayName: "Воскресенье", revenue: 35000 },
]

const DEMO_TOP_COWORKINGS = [
    { id: 1, name: "Коворкинг Центр", totalRevenue: 89000, city: "Москва", image: null },
    { id: 2, name: "WorkSpace Pro", totalRevenue: 76000, city: "Санкт-Петербург", image: null },
    { id: 3, name: "Creative Hub", totalRevenue: 64000, city: "Москва", image: null },
    { id: 4, name: "Business Loft", totalRevenue: 52000, city: "Казань", image: null },
    { id: 5, name: "Open Office", totalRevenue: 41000, city: "Новосибирск", image: null },
]

const FinanceStatisticsPage: React.FC = () => {
    const [loading, setLoading] = useState(true)

    // Фильтры
    const [startDate, setStartDate] = useState(() => {
        const d = new Date()
        d.setMonth(d.getMonth() - 3)
        return d.toISOString().split("T")[0]
    })
    const [endDate, setEndDate] = useState(() => new Date().toISOString().split("T")[0])
    const [period, setPeriod] = useState("month")

    // Данные (с демо-значениями)
    const [revenue, setRevenue] = useState<any>({ totalRevenue: 1039000 })
    const [revenueTrend, setRevenueTrend] = useState<any[]>(DEMO_REVENUE_TREND)
    const [averageTicket, setAverageTicket] = useState<any>({ average: 2850, totalBookings: 365 })
    const [profitableDays, setProfitableDays] = useState<any[]>(DEMO_PROFITABLE_DAYS)
    const [topCoworkings, setTopCoworkings] = useState<any[]>(DEMO_TOP_COWORKINGS)
    const [bookingStatus, setBookingStatus] = useState<any[]>(DEMO_BOOKING_STATUS)
    const [conversion, setConversion] = useState<any>({
        conversionRate: 78.5,
        completedBookings: 245,
        totalBookings: 312,
    })

    const loadData = useCallback(async () => {
        setLoading(true)
        try {
            const params = { startDate, endDate, period }
            const [revenueData, trendData, ticketData, daysData, topData, statusData, conversionData] = await Promise.all([
                fetchRevenueOverview(params).catch(() => ({ totalRevenue: 1039000 })),
                fetchRevenueTrend(params).catch(() => DEMO_REVENUE_TREND),
                fetchAverageTicket(params).catch(() => ({ average: 2850, totalBookings: 365 })),
                fetchProfitableDays(params).catch(() => DEMO_PROFITABLE_DAYS),
                fetchTopCoworkingsByRevenue({ ...params, limit: 5 }).catch(() => DEMO_TOP_COWORKINGS),
                fetchBookingStatusStats(params).catch(() => DEMO_BOOKING_STATUS),
                fetchBookingConversion(params).catch(() => ({
                    conversionRate: 78.5,
                    completedBookings: 245,
                    totalBookings: 312,
                })),
            ])

            setRevenue(revenueData)
            setRevenueTrend(trendData.length ? trendData : DEMO_REVENUE_TREND)
            setAverageTicket(ticketData)
            setProfitableDays(
                (daysData.length ? daysData : DEMO_PROFITABLE_DAYS).map((d: any) => ({
                    ...d,
                    dayName: d.dayName || DAY_NAMES[d.dayOfWeek] || d.dayOfWeek,
                })),
            )
            setTopCoworkings(topData.length ? topData : DEMO_TOP_COWORKINGS)
            setBookingStatus(
                (statusData.length ? statusData : DEMO_BOOKING_STATUS).map((s: any) => ({
                    ...s,
                    statusName: s.statusName || STATUS_LABELS[s.status] || s.status,
                })),
            )
            setConversion(conversionData)
        } catch (error) {
            console.error("Error loading finance statistics:", error)
        } finally {
            setLoading(false)
        }
    }, [startDate, endDate, period])

    useEffect(() => {
        loadData()
    }, [])

    const handleApplyFilter = () => {
        loadData()
    }

    const handleResetFilter = () => {
        const d = new Date()
        d.setMonth(d.getMonth() - 3)
        setStartDate(d.toISOString().split("T")[0])
        setEndDate(new Date().toISOString().split("T")[0])
        setPeriod("month")
    }

    const formatCurrency = (value: number) => {
        return new Intl.NumberFormat("ru-RU", {
            style: "currency",
            currency: "RUB",
            maximumFractionDigits: 0,
        }).format(value)
    }

    return (
        <Container maxWidth="xl" sx={{ mt: 4, mb: 4 }}>
            <Box sx={{ mb: 3 }}>
                <Link href="/" passHref>
                    <Button startIcon={<ArrowBackIcon />} variant="outlined" sx={{ mb: 2 }}>
                        Назад
                    </Button>
                </Link>
                <Typography variant="h4" fontWeight={700}>
                    💰 Финансовая статистика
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
            <Grid container spacing={3} sx={{ mb: 4 }}>
                <Grid item xs={12} sm={6} md={3}>
                    <KPICard
                        title="Общая выручка"
                        value={formatCurrency(revenue?.totalRevenue || 0)}
                        icon={<AttachMoneyIcon />}
                        color="#4caf50"
                        loading={loading}
                    />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <KPICard
                        title="Средний чек"
                        value={formatCurrency(averageTicket?.average || 0)}
                        subtitle={`${averageTicket?.totalBookings || 0} бронирований`}
                        icon={<ReceiptIcon />}
                        color="#2196f3"
                        loading={loading}
                    />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <KPICard
                        title="Конверсия"
                        value={`${(conversion?.conversionRate || 0).toFixed(1)}%`}
                        subtitle={`${conversion?.completedBookings || 0} из ${conversion?.totalBookings || 0}`}
                        icon={<TrendingUpIcon />}
                        color="#ff9800"
                        loading={loading}
                    />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <KPICard
                        title="Топ коворкингов"
                        value={topCoworkings.length}
                        subtitle="с выручкой"
                        icon={<CalendarTodayIcon />}
                        color="#9c27b0"
                        loading={loading}
                    />
                </Grid>
            </Grid>

            {/* Charts Row 1 */}
            <Grid container spacing={3} sx={{ mb: 4 }}>
                <Grid item xs={12} md={8}>
                    <ChartCard title="Динамика выручки" subtitle="Выручка по периодам" loading={loading} height={350}>
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={revenueTrend}>
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis dataKey="period" />
                                <YAxis tickFormatter={(v) => `${(v / 1000).toFixed(0)}K`} />
                                <Tooltip formatter={(value: number) => [formatCurrency(value), "Выручка"]} />
                                <Legend />
                                <Line
                                    type="monotone"
                                    dataKey="revenue"
                                    name="Выручка"
                                    stroke="#4caf50"
                                    strokeWidth={3}
                                    dot={{ fill: "#4caf50", strokeWidth: 2, r: 4 }}
                                    activeDot={{ r: 8 }}
                                />
                                <Line
                                    type="monotone"
                                    dataKey="count"
                                    name="Бронирования"
                                    stroke="#2196f3"
                                    strokeWidth={2}
                                    dot={{ fill: "#2196f3", strokeWidth: 2, r: 3 }}
                                />
                            </LineChart>
                        </ResponsiveContainer>
                    </ChartCard>
                </Grid>
                <Grid item xs={12} md={4}>
                    <ChartCard title="Статусы бронирований" subtitle="Распределение по статусам" loading={loading} height={350}>
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={bookingStatus}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={60}
                                    outerRadius={100}
                                    paddingAngle={5}
                                    dataKey="count"
                                    nameKey="statusName"
                                    label={({ statusName, percentage }) => `${statusName}: ${percentage?.toFixed(0) || 0}%`}
                                >
                                    {bookingStatus.map((_, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip />
                            </PieChart>
                        </ResponsiveContainer>
                    </ChartCard>
                </Grid>
            </Grid>

            {/* Charts Row 2 */}
            <Grid container spacing={3}>
                <Grid item xs={12} md={6}>
                    <ChartCard title="Выручка по дням недели" subtitle="Самые прибыльные дни" loading={loading} height={300}>
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={profitableDays} layout="vertical">
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis type="number" tickFormatter={(v) => `${(v / 1000).toFixed(0)}K`} />
                                <YAxis dataKey="dayName" type="category" width={100} />
                                <Tooltip formatter={(value: number) => [formatCurrency(value), "Выручка"]} />
                                <Bar dataKey="revenue" fill="#2196f3" radius={[0, 4, 4, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </ChartCard>
                </Grid>
                <Grid item xs={12} md={6}>
                    <TopList
                        title="Топ-5 коворкингов по выручке"
                        loading={loading}
                        items={topCoworkings.map((cw, index) => ({
                            rank: index + 1,
                            name: cw.name,
                            value: formatCurrency(cw.totalRevenue),
                            subtitle: cw.city || "Город не указан",
                            image: cw.image,
                        }))}
                    />
                </Grid>
            </Grid>
        </Container>
    )
}

export default FinanceStatisticsPage
