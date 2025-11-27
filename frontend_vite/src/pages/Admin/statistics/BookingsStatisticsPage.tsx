"use client"

import type React from "react"
import { useState } from "react"
import { Container, Typography, Box, Grid, Button } from "@mui/material"
import Link from "next/link"
import ArrowBackIcon from "@mui/icons-material/ArrowBack"
import EventIcon from "@mui/icons-material/Event"
import AccessTimeIcon from "@mui/icons-material/AccessTime"
import HotelIcon from "@mui/icons-material/Hotel"
import TimelineIcon from "@mui/icons-material/Timeline"
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell,
    AreaChart,
    Area,
    ScatterChart,
    Scatter,
    ZAxis,
} from "recharts"
import KPICard from "../../../components/statistics/KPICard"
import ChartCard from "../../../components/statistics/ChartCard"
import DateRangeFilter from "../../../components/statistics/DateRangeFilter"

const COLORS = ["#4caf50", "#2196f3", "#ff9800", "#f44336", "#9c27b0", "#00bcd4"]

// Демо-данные
const DEMO_PEAK_HOURS = [
    { hour: 9, hourLabel: "9:00", count: 45 },
    { hour: 10, hourLabel: "10:00", count: 78 },
    { hour: 11, hourLabel: "11:00", count: 92 },
    { hour: 12, hourLabel: "12:00", count: 65 },
    { hour: 13, hourLabel: "13:00", count: 54 },
    { hour: 14, hourLabel: "14:00", count: 87 },
    { hour: 15, hourLabel: "15:00", count: 95 },
    { hour: 16, hourLabel: "16:00", count: 82 },
    { hour: 17, hourLabel: "17:00", count: 68 },
    { hour: 18, hourLabel: "18:00", count: 42 },
]

const DEMO_STATUS_BREAKDOWN = {
    total: 375,
    breakdown: [
        { status: "completed", statusName: "Завершено", count: 245, percentage: 65.3 },
        { status: "pending", statusName: "Ожидает", count: 78, percentage: 20.8 },
        { status: "cancelled", statusName: "Отменено", count: 52, percentage: 13.9 },
    ],
}

const DEMO_SEASONALITY = [
    { month: 1, monthName: "Январь", bookings: 120 },
    { month: 2, monthName: "Февраль", bookings: 145 },
    { month: 3, monthName: "Март", bookings: 178 },
    { month: 4, monthName: "Апрель", bookings: 198 },
    { month: 5, monthName: "Май", bookings: 212 },
    { month: 6, monthName: "Июнь", bookings: 189 },
]

const DEMO_OCCUPANCY = [
    { coworkingName: "Коворкинг Центр", occupancyRate: 85 },
    { coworkingName: "WorkSpace Pro", occupancyRate: 72 },
    { coworkingName: "Creative Hub", occupancyRate: 68 },
    { coworkingName: "Business Loft", occupancyRate: 61 },
    { coworkingName: "Open Office", occupancyRate: 54 },
]

const BookingsStatisticsPage: React.FC = () => {
    const [loading, setLoading] = useState(false)

    // Фильтры
    const [startDate, setStartDate] = useState(() => {
        const d = new Date()
        d.setMonth(d.getMonth() - 6)
        return d.toISOString().split("T")[0]
    })
    const [endDate, setEndDate] = useState(() => new Date().toISOString().split("T")[0])
    const [period, setPeriod] = useState("month")

    // Данные с демо-значениями
    const [rentalCount] = useState<any>({ total: 375 })
    const [occupancy] = useState<any[]>(DEMO_OCCUPANCY)
    const [peakHours] = useState<any[]>(DEMO_PEAK_HOURS)
    const [duration] = useState<any>({ averageMinutes: 185, averageHours: 3.08 })
    const [statusBreakdown] = useState<any>(DEMO_STATUS_BREAKDOWN)
    const [seasonality] = useState<any[]>(DEMO_SEASONALITY)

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

    // Создаем данные для тепловой карты
    const generateHeatMapData = () => {
        const days = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"]
        const hours = Array.from({ length: 12 }, (_, i) => i + 8)
        const data: any[] = []

        days.forEach((day, dayIndex) => {
            hours.forEach((hour) => {
                const peakHour = peakHours.find((p: any) => p.hour === hour)
                data.push({
                    day,
                    hour: `${hour}:00`,
                    dayIndex,
                    hourIndex: hour,
                    value: peakHour ? peakHour.count * (1 + Math.random() * 0.3) : Math.random() * 10,
                })
            })
        })

        return data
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
                    📅 Статистика бронирований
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
                        title="Всего бронирований"
                        value={rentalCount?.total || 0}
                        icon={<EventIcon />}
                        color="#2196f3"
                        loading={loading}
                    />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <KPICard
                        title="Средняя длительность"
                        value={`${duration?.averageHours?.toFixed(1) || 0} ч`}
                        subtitle={`${duration?.averageMinutes?.toFixed(0) || 0} минут`}
                        icon={<AccessTimeIcon />}
                        color="#4caf50"
                        loading={loading}
                    />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <KPICard
                        title="Средняя загрузка"
                        value={`${(occupancy.reduce((sum, o) => sum + (o.occupancyRate || 0), 0) / Math.max(occupancy.length, 1)).toFixed(1)}%`}
                        icon={<HotelIcon />}
                        color="#ff9800"
                        loading={loading}
                    />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <KPICard
                        title="Пиковый час"
                        value={
                            peakHours.length > 0
                                ? `${peakHours.reduce((max, p) => (p.count > max.count ? p : max), peakHours[0])?.hour}:00`
                                : "N/A"
                        }
                        subtitle={`${peakHours.reduce((max, p) => (p.count > max.count ? p : max), peakHours[0])?.count || 0} бронирований`}
                        icon={<TimelineIcon />}
                        color="#9c27b0"
                        loading={loading}
                    />
                </Grid>
            </Grid>

            {/* Charts Row 1 */}
            <Grid container spacing={3} sx={{ mb: 4 }}>
                <Grid item xs={12} md={8}>
                    <ChartCard
                        title="Пиковые часы бронирований"
                        subtitle="Распределение по времени суток"
                        loading={loading}
                        height={350}
                    >
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={peakHours}>
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis dataKey="hourLabel" />
                                <YAxis />
                                <Tooltip />
                                <Legend />
                                <Bar dataKey="count" name="Бронирования" fill="#2196f3" radius={[4, 4, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </ChartCard>
                </Grid>
                <Grid item xs={12} md={4}>
                    <ChartCard title="Статусы бронирований" subtitle="Распределение" loading={loading} height={350}>
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={statusBreakdown?.breakdown || []}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={50}
                                    outerRadius={90}
                                    paddingAngle={5}
                                    dataKey="count"
                                    nameKey="statusName"
                                    label={({ statusName, percentage }) => `${statusName}: ${percentage?.toFixed(0)}%`}
                                >
                                    {(statusBreakdown?.breakdown || []).map((_: any, index: number) => (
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
            <Grid container spacing={3} sx={{ mb: 4 }}>
                <Grid item xs={12} md={6}>
                    <ChartCard
                        title="Сезонность бронирований"
                        subtitle="Количество бронирований по месяцам"
                        loading={loading}
                        height={300}
                    >
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={seasonality}>
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis dataKey="monthName" />
                                <YAxis />
                                <Tooltip />
                                <Legend />
                                <Area
                                    type="monotone"
                                    dataKey="bookings"
                                    name="Бронирования"
                                    stroke="#4caf50"
                                    fill="#4caf5050"
                                    strokeWidth={2}
                                />
                            </AreaChart>
                        </ResponsiveContainer>
                    </ChartCard>
                </Grid>
                <Grid item xs={12} md={6}>
                    <ChartCard title="Загрузка коворкингов" subtitle="Процент заполненности" loading={loading} height={300}>
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={occupancy.slice(0, 10)} layout="vertical">
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis type="number" domain={[0, 100]} tickFormatter={(v) => `${v}%`} />
                                <YAxis dataKey="coworkingName" type="category" width={120} />
                                <Tooltip formatter={(value: number) => [`${value.toFixed(1)}%`, "Загрузка"]} />
                                <Bar dataKey="occupancyRate" fill="#ff9800" radius={[0, 4, 4, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </ChartCard>
                </Grid>
            </Grid>

            {/* Heat Map */}
            <Grid container spacing={3}>
                <Grid item xs={12}>
                    <ChartCard
                        title="Тепловая карта загрузки"
                        subtitle="Активность по дням недели и часам"
                        loading={loading}
                        height={400}
                    >
                        <ResponsiveContainer width="100%" height="100%">
                            <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 60 }}>
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis dataKey="hourIndex" type="number" domain={[8, 20]} tickFormatter={(v) => `${v}:00`} name="Час" />
                                <YAxis
                                    dataKey="dayIndex"
                                    type="number"
                                    domain={[0, 6]}
                                    tickFormatter={(v) => ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"][v] || ""}
                                    name="День"
                                />
                                <ZAxis dataKey="value" range={[50, 400]} name="Загрузка" />
                                <Tooltip formatter={(value: number) => [`${value.toFixed(0)} бронирований`]} />
                                <Scatter data={generateHeatMapData()} fill="#2196f3" fillOpacity={0.6} />
                            </ScatterChart>
                        </ResponsiveContainer>
                    </ChartCard>
                </Grid>
            </Grid>
        </Container>
    )
}

export default BookingsStatisticsPage
