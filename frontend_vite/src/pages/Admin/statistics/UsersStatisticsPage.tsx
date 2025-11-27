"use client"

import type React from "react"
import { useState } from "react"
import { Container, Typography, Box, Grid, Button, Chip } from "@mui/material"
import Link from "next/link"
import ArrowBackIcon from "@mui/icons-material/ArrowBack"
import PersonAddIcon from "@mui/icons-material/PersonAdd"
import GroupIcon from "@mui/icons-material/Group"
import TrendingUpIcon from "@mui/icons-material/TrendingUp"
import StarIcon from "@mui/icons-material/Star"
import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell,
} from "recharts"
import KPICard from "../../../components/statistics/KPICard"
import ChartCard from "../../../components/statistics/ChartCard"
import DateRangeFilter from "../../../components/statistics/DateRangeFilter"
import DataTable from "../../../components/statistics/DataTable"

// Демо данные
const DEMO_DAILY_STATS = [
    { date: "2024-01-15", count: 12 },
    { date: "2024-01-16", count: 8 },
    { date: "2024-01-17", count: 15 },
    { date: "2024-01-18", count: 22 },
    { date: "2024-01-19", count: 18 },
    { date: "2024-01-20", count: 9 },
    { date: "2024-01-21", count: 14 },
]

const DEMO_TOP_USERS = [
    {
        rank: 1,
        id: 1,
        name: "Иван Петров",
        email: "ivan@example.com",
        totalBookings: 45,
        totalSpent: 125000,
        firstBooking: "2024-01-15",
    },
    {
        rank: 2,
        id: 2,
        name: "Мария Сидорова",
        email: "maria@example.com",
        totalBookings: 38,
        totalSpent: 98000,
        firstBooking: "2024-02-01",
    },
    {
        rank: 3,
        id: 3,
        name: "Алексей Козлов",
        email: "alex@example.com",
        totalBookings: 32,
        totalSpent: 87000,
        firstBooking: "2024-01-20",
    },
    {
        rank: 4,
        id: 4,
        name: "Ольга Новикова",
        email: "olga@example.com",
        totalBookings: 28,
        totalSpent: 76000,
        firstBooking: "2024-02-10",
    },
    {
        rank: 5,
        id: 5,
        name: "Дмитрий Волков",
        email: "dmitry@example.com",
        totalBookings: 24,
        totalSpent: 65000,
        firstBooking: "2024-01-25",
    },
]

const UsersStatisticsPage: React.FC = () => {
    const [loading, setLoading] = useState(false)

    const [startDate, setStartDate] = useState(() => {
        const d = new Date()
        d.setMonth(d.getMonth() - 3)
        return d.toISOString().split("T")[0]
    })
    const [endDate, setEndDate] = useState(() => new Date().toISOString().split("T")[0])
    const [period, setPeriod] = useState("month")

    // Демо данные
    const newUsers = { total: 156, dailyStats: DEMO_DAILY_STATS, growth: { percentage: 12.5 } }
    const activeUsers = { total: 89, minBookings: 2, activityLevels: { low: 45, medium: 32, high: 12 } }
    const topUsers = DEMO_TOP_USERS
    const conversion = { conversionRate: 68.5, convertedUsers: 107, totalRegistered: 156, averageTimeToFirstBooking: 4.2 }

    const handleApplyFilter = () => {
        setLoading(true)
        setTimeout(() => setLoading(false), 500)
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

    const activityLevelsData = [
        { name: "Низкая", value: activeUsers.activityLevels.low, color: "#f44336" },
        { name: "Средняя", value: activeUsers.activityLevels.medium, color: "#ff9800" },
        { name: "Высокая", value: activeUsers.activityLevels.high, color: "#4caf50" },
    ]

    const tableColumns = [
        { id: "rank", label: "#", minWidth: 50 },
        { id: "name", label: "Имя", minWidth: 150 },
        { id: "email", label: "Email", minWidth: 200 },
        {
            id: "totalBookings",
            label: "Бронирований",
            minWidth: 120,
            align: "center" as const,
            format: (value: number) => <Chip label={value} size="small" color="primary" />,
        },
        {
            id: "totalSpent",
            label: "Потрачено",
            minWidth: 130,
            align: "right" as const,
            format: (value: number) => formatCurrency(value),
        },
        {
            id: "firstBooking",
            label: "Первое бронирование",
            minWidth: 150,
            format: (value: string | null) => (value ? new Date(value).toLocaleDateString("ru-RU") : "—"),
        },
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
                    👥 Статистика пользователей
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
                        title="Новые пользователи"
                        value={newUsers.total}
                        trend={newUsers.growth.percentage}
                        trendLabel="к прошлому периоду"
                        icon={<PersonAddIcon />}
                        color="#4caf50"
                        loading={loading}
                    />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <KPICard
                        title="Активные пользователи"
                        value={activeUsers.total}
                        subtitle={`мин. ${activeUsers.minBookings} бронирования`}
                        icon={<GroupIcon />}
                        color="#2196f3"
                        loading={loading}
                    />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <KPICard
                        title="Конверсия"
                        value={`${conversion.conversionRate.toFixed(1)}%`}
                        subtitle={`${conversion.convertedUsers} из ${conversion.totalRegistered}`}
                        icon={<TrendingUpIcon />}
                        color="#ff9800"
                        loading={loading}
                    />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <KPICard
                        title="Ср. время до первой аренды"
                        value={`${conversion.averageTimeToFirstBooking.toFixed(0)} дн.`}
                        icon={<StarIcon />}
                        color="#9c27b0"
                        loading={loading}
                    />
                </Grid>
            </Grid>

            <Grid container spacing={3} sx={{ mb: 4 }}>
                <Grid item xs={12} md={8}>
                    <ChartCard title="Динамика регистраций" subtitle="Новые пользователи по дням" loading={loading} height={350}>
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={newUsers.dailyStats}>
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis
                                    dataKey="date"
                                    tickFormatter={(v) => new Date(v).toLocaleDateString("ru-RU", { day: "2-digit", month: "short" })}
                                />
                                <YAxis />
                                <Tooltip labelFormatter={(v) => new Date(v).toLocaleDateString("ru-RU")} />
                                <Legend />
                                <Line
                                    type="monotone"
                                    dataKey="count"
                                    name="Регистрации"
                                    stroke="#4caf50"
                                    strokeWidth={3}
                                    dot={{ fill: "#4caf50", strokeWidth: 2, r: 4 }}
                                    activeDot={{ r: 8 }}
                                />
                            </LineChart>
                        </ResponsiveContainer>
                    </ChartCard>
                </Grid>
                <Grid item xs={12} md={4}>
                    <ChartCard title="Уровни активности" subtitle="Распределение пользователей" loading={loading} height={350}>
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={activityLevelsData}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={60}
                                    outerRadius={100}
                                    paddingAngle={5}
                                    dataKey="value"
                                    nameKey="name"
                                    label={({ name, value }) => `${name}: ${value}`}
                                >
                                    {activityLevelsData.map((entry, index) => (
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
                <Grid item xs={12}>
                    <DataTable
                        title="Топ пользователей по бронированиям"
                        columns={tableColumns}
                        rows={topUsers}
                        loading={loading}
                        rowsPerPageOptions={[5, 10, 25]}
                    />
                </Grid>
            </Grid>
        </Container>
    )
}

export default UsersStatisticsPage
