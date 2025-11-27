"use client"

import type React from "react"
import { useState } from "react"
import { Container, Typography, Box, Grid, Button, Tabs, Tab, Chip } from "@mui/material"
import Link from "next/link"
import ArrowBackIcon from "@mui/icons-material/ArrowBack"
import BusinessIcon from "@mui/icons-material/Business"
import AttachMoneyIcon from "@mui/icons-material/AttachMoney"
import StarIcon from "@mui/icons-material/Star"
import FavoriteIcon from "@mui/icons-material/Favorite"
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    ScatterChart,
    Scatter,
    ZAxis,
    RadarChart,
    Radar,
    PolarGrid,
    PolarAngleAxis,
    PolarRadiusAxis,
    Legend,
} from "recharts"
import KPICard from "../../../components/statistics/KPICard"
import ChartCard from "../../../components/statistics/ChartCard"
import DateRangeFilter from "../../../components/statistics/DateRangeFilter"
import DataTable from "../../../components/statistics/DataTable"

interface TabPanelProps {
    children?: React.ReactNode
    index: number
    value: number
}

function TabPanel(props: TabPanelProps) {
    const { children, value, index, ...other } = props
    return (
        <div role="tabpanel" hidden={value !== index} {...other}>
            {value === index && <Box sx={{ pt: 3 }}>{children}</Box>}
        </div>
    )
}

// Демо данные
const DEMO_BY_BOOKINGS = [
    {
        rank: 1,
        id: 1,
        name: "Коворкинг Центр",
        city: "Москва",
        category: "Офис",
        totalBookings: 145,
        totalRevenue: 435000,
        avgRating: 4.8,
        userFavorite: 89,
    },
    {
        rank: 2,
        id: 2,
        name: "WorkSpace Pro",
        city: "Санкт-Петербург",
        category: "Переговорная",
        totalBookings: 128,
        totalRevenue: 384000,
        avgRating: 4.6,
        userFavorite: 72,
    },
    {
        rank: 3,
        id: 3,
        name: "Creative Hub",
        city: "Москва",
        category: "Творческое",
        totalBookings: 112,
        totalRevenue: 336000,
        avgRating: 4.5,
        userFavorite: 65,
    },
    {
        rank: 4,
        id: 4,
        name: "Business Loft",
        city: "Казань",
        category: "Офис",
        totalBookings: 98,
        totalRevenue: 294000,
        avgRating: 4.3,
        userFavorite: 54,
    },
    {
        rank: 5,
        id: 5,
        name: "Open Office",
        city: "Новосибирск",
        category: "Открытое",
        totalBookings: 87,
        totalRevenue: 261000,
        avgRating: 4.2,
        userFavorite: 48,
    },
]

const DEMO_TIME_OCCUPANCY = [
    { hour: 9, hourLabel: "9:00", percentage: 35 },
    { hour: 10, hourLabel: "10:00", percentage: 65 },
    { hour: 11, hourLabel: "11:00", percentage: 85 },
    { hour: 12, hourLabel: "12:00", percentage: 55 },
    { hour: 13, hourLabel: "13:00", percentage: 45 },
    { hour: 14, hourLabel: "14:00", percentage: 78 },
    { hour: 15, hourLabel: "15:00", percentage: 92 },
    { hour: 16, hourLabel: "16:00", percentage: 88 },
    { hour: 17, hourLabel: "17:00", percentage: 72 },
    { hour: 18, hourLabel: "18:00", percentage: 42 },
]

const CoworkingsStatisticsPage: React.FC = () => {
    const [loading, setLoading] = useState(false)
    const [tabValue, setTabValue] = useState(0)

    const [startDate, setStartDate] = useState(() => {
        const d = new Date()
        d.setMonth(d.getMonth() - 3)
        return d.toISOString().split("T")[0]
    })
    const [endDate, setEndDate] = useState(() => new Date().toISOString().split("T")[0])
    const [period, setPeriod] = useState("month")

    const byBookings = DEMO_BY_BOOKINGS
    const byRevenue = [...DEMO_BY_BOOKINGS].sort((a, b) => b.totalRevenue - a.totalRevenue)
    const byRating = [...DEMO_BY_BOOKINGS].sort((a, b) => b.avgRating - a.avgRating)
    const byFavorites = [...DEMO_BY_BOOKINGS].sort((a, b) => b.userFavorite - a.userFavorite)
    const timeOccupancy = DEMO_TIME_OCCUPANCY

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

    const tableColumns = [
        { id: "rank", label: "#", minWidth: 50 },
        { id: "name", label: "Название", minWidth: 200 },
        { id: "city", label: "Город", minWidth: 100 },
        { id: "category", label: "Категория", minWidth: 120 },
        {
            id: "totalBookings",
            label: "Бронирований",
            minWidth: 120,
            align: "center" as const,
            format: (value: number) => <Chip label={value} size="small" color="primary" />,
        },
        {
            id: "totalRevenue",
            label: "Выручка",
            minWidth: 130,
            align: "right" as const,
            format: (value: number) => formatCurrency(value),
        },
        {
            id: "avgRating",
            label: "Рейтинг",
            minWidth: 100,
            align: "center" as const,
            format: (value: number) => (
                <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                    <StarIcon sx={{ color: "#ff9800", fontSize: 18 }} />
                    <Typography variant="body2">{value?.toFixed(1) || "—"}</Typography>
                </Box>
            ),
        },
        {
            id: "userFavorite",
            label: "В избранном",
            minWidth: 100,
            align: "center" as const,
            format: (value: number) => (
                <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                    <FavoriteIcon sx={{ color: "#f44336", fontSize: 18 }} />
                    <Typography variant="body2">{value || 0}</Typography>
                </Box>
            ),
        },
    ]

    const scatterData = byBookings.map((cw) => ({
        name: cw.name,
        bookings: cw.totalBookings,
        revenue: cw.totalRevenue,
        rating: cw.avgRating || 3,
    }))

    const radarData = byBookings.slice(0, 5).map((cw) => ({
        name: cw.name.substring(0, 15),
        bookings: (cw.totalBookings / Math.max(...byBookings.map((c) => c.totalBookings))) * 100,
        revenue: (cw.totalRevenue / Math.max(...byRevenue.map((c) => c.totalRevenue))) * 100,
        rating: (cw.avgRating || 0) * 20,
        favorites: ((cw.userFavorite || 0) / Math.max(...byFavorites.map((c) => c.userFavorite || 1))) * 100,
    }))

    return (
        <Container maxWidth="xl" sx={{ mt: 4, mb: 4 }}>
            <Box sx={{ mb: 3 }}>
                <Link href="/" passHref>
                    <Button startIcon={<ArrowBackIcon />} variant="outlined" sx={{ mb: 2 }}>
                        Назад
                    </Button>
                </Link>
                <Typography variant="h4" fontWeight={700}>
                    🏢 Статистика коворкингов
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
                        title="Всего коворкингов"
                        value={byBookings.length}
                        icon={<BusinessIcon />}
                        color="#2196f3"
                        loading={loading}
                    />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <KPICard
                        title="Общая выручка"
                        value={formatCurrency(byRevenue.reduce((sum, cw) => sum + (cw.totalRevenue || 0), 0))}
                        icon={<AttachMoneyIcon />}
                        color="#4caf50"
                        loading={loading}
                    />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <KPICard
                        title="Средний рейтинг"
                        value={`${(byRating.reduce((sum, cw) => sum + (cw.avgRating || 0), 0) / Math.max(byRating.length, 1)).toFixed(1)} ⭐`}
                        icon={<StarIcon />}
                        color="#ff9800"
                        loading={loading}
                    />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <KPICard
                        title="В избранном (всего)"
                        value={byFavorites.reduce((sum, cw) => sum + (cw.userFavorite || 0), 0)}
                        icon={<FavoriteIcon />}
                        color="#f44336"
                        loading={loading}
                    />
                </Grid>
            </Grid>

            <Box sx={{ borderBottom: 1, borderColor: "divider", mb: 2 }}>
                <Tabs value={tabValue} onChange={(_, v) => setTabValue(v)}>
                    <Tab label="Сравнение" />
                    <Tab label="По бронированиям" />
                    <Tab label="По выручке" />
                    <Tab label="По рейтингу" />
                </Tabs>
            </Box>

            <TabPanel value={tabValue} index={0}>
                <Grid container spacing={3}>
                    <Grid item xs={12} md={6}>
                        <ChartCard
                            title="Корреляция: Бронирования vs Выручка"
                            subtitle="Размер точки = рейтинг"
                            loading={loading}
                            height={350}
                        >
                            <ResponsiveContainer width="100%" height="100%">
                                <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                                    <CartesianGrid strokeDasharray="3 3" />
                                    <XAxis dataKey="bookings" type="number" name="Бронирования" />
                                    <YAxis
                                        dataKey="revenue"
                                        type="number"
                                        name="Выручка"
                                        tickFormatter={(v) => `${(v / 1000).toFixed(0)}K`}
                                    />
                                    <ZAxis dataKey="rating" range={[50, 400]} name="Рейтинг" />
                                    <Tooltip />
                                    <Scatter data={scatterData} fill="#2196f3" fillOpacity={0.6} />
                                </ScatterChart>
                            </ResponsiveContainer>
                        </ChartCard>
                    </Grid>
                    <Grid item xs={12} md={6}>
                        <ChartCard
                            title="Топ-5: Сравнение показателей"
                            subtitle="Нормализованные значения"
                            loading={loading}
                            height={350}
                        >
                            <ResponsiveContainer width="100%" height="100%">
                                <RadarChart data={radarData}>
                                    <PolarGrid />
                                    <PolarAngleAxis dataKey="name" />
                                    <PolarRadiusAxis angle={30} domain={[0, 100]} />
                                    <Radar name="Бронирования" dataKey="bookings" stroke="#2196f3" fill="#2196f3" fillOpacity={0.3} />
                                    <Radar name="Выручка" dataKey="revenue" stroke="#4caf50" fill="#4caf50" fillOpacity={0.3} />
                                    <Radar name="Рейтинг" dataKey="rating" stroke="#ff9800" fill="#ff9800" fillOpacity={0.3} />
                                    <Legend />
                                </RadarChart>
                            </ResponsiveContainer>
                        </ChartCard>
                    </Grid>
                    <Grid item xs={12}>
                        <ChartCard
                            title="Загрузка по часам"
                            subtitle="Процент бронирований по времени суток"
                            loading={loading}
                            height={300}
                        >
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={timeOccupancy}>
                                    <CartesianGrid strokeDasharray="3 3" />
                                    <XAxis dataKey="hourLabel" />
                                    <YAxis tickFormatter={(v) => `${v}%`} />
                                    <Tooltip formatter={(v: number) => [`${v.toFixed(1)}%`, "Загрузка"]} />
                                    <Bar dataKey="percentage" fill="#9c27b0" radius={[4, 4, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </ChartCard>
                    </Grid>
                </Grid>
            </TabPanel>

            <TabPanel value={tabValue} index={1}>
                <Grid container spacing={3}>
                    <Grid item xs={12} md={6}>
                        <ChartCard title="Топ-10 по бронированиям" loading={loading} height={400}>
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={byBookings.slice(0, 10)} layout="vertical">
                                    <CartesianGrid strokeDasharray="3 3" />
                                    <XAxis type="number" />
                                    <YAxis dataKey="name" type="category" width={150} />
                                    <Tooltip />
                                    <Bar dataKey="totalBookings" name="Бронирования" fill="#2196f3" radius={[0, 4, 4, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </ChartCard>
                    </Grid>
                    <Grid item xs={12} md={6}>
                        <DataTable title="Рейтинг по бронированиям" columns={tableColumns} rows={byBookings} loading={loading} />
                    </Grid>
                </Grid>
            </TabPanel>

            <TabPanel value={tabValue} index={2}>
                <Grid container spacing={3}>
                    <Grid item xs={12} md={6}>
                        <ChartCard title="Топ-10 по выручке" loading={loading} height={400}>
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={byRevenue.slice(0, 10)} layout="vertical">
                                    <CartesianGrid strokeDasharray="3 3" />
                                    <XAxis type="number" tickFormatter={(v) => `${(v / 1000).toFixed(0)}K`} />
                                    <YAxis dataKey="name" type="category" width={150} />
                                    <Tooltip formatter={(v: number) => [formatCurrency(v), "Выручка"]} />
                                    <Bar dataKey="totalRevenue" name="Выручка" fill="#4caf50" radius={[0, 4, 4, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </ChartCard>
                    </Grid>
                    <Grid item xs={12} md={6}>
                        <DataTable title="Рейтинг по выручке" columns={tableColumns} rows={byRevenue} loading={loading} />
                    </Grid>
                </Grid>
            </TabPanel>

            <TabPanel value={tabValue} index={3}>
                <Grid container spacing={3}>
                    <Grid item xs={12} md={6}>
                        <ChartCard title="Топ-10 по рейтингу" loading={loading} height={400}>
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={byRating.slice(0, 10)} layout="vertical">
                                    <CartesianGrid strokeDasharray="3 3" />
                                    <XAxis type="number" domain={[0, 5]} />
                                    <YAxis dataKey="name" type="category" width={150} />
                                    <Tooltip formatter={(v: number) => [v.toFixed(2), "Рейтинг"]} />
                                    <Bar dataKey="avgRating" name="Рейтинг" fill="#ff9800" radius={[0, 4, 4, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </ChartCard>
                    </Grid>
                    <Grid item xs={12} md={6}>
                        <DataTable title="Рейтинг по оценкам" columns={tableColumns} rows={byRating} loading={loading} />
                    </Grid>
                </Grid>
            </TabPanel>
        </Container>
    )
}

export default CoworkingsStatisticsPage
