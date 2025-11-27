"use client"

import { Link } from "react-router-dom";
import type React from "react"
import { useEffect, useState, useCallback } from "react"
import { Container, Typography, Box, Button } from "@mui/material"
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
    fetchFinancialSummary,
    fetchMonthlyRevenue,
} from "../../../api/statistics"

import {CoworkingStatsDto, PeriodDto} from "types/statistics"


const COLORS = ["#4caf50", "#2196f3", "#ff9800", "#f44336", "#9c27b0"]

// Константы для преобразования данных
const DAY_NAMES: { [key: number]: string } = {
    0: "Воскресенье",
    1: "Понедельник",
    2: "Вторник",
    3: "Среда",
    4: "Четверг",
    5: "Пятница",
    6: "Суббота"
}

const STATUS_LABELS: { [key: string]: string } = {
    // Основные статусы аренд
    "pending": "Ожидает подтверждения",
    "confirmed": "Подтверждено",
    "completed": "Завершено",
    "cancelled": "Отменено",
    "rejected": "Отклонено",

    // Статусы платежей
    "pending_payment": "Ожидает оплаты",
    "paid": "Оплачено",
    "refunded": "Возврат",
    "failed": "Ошибка оплаты",

    // Другие возможные статусы
    "active": "Активно",
    "expired": "Истекло",
    "no_show": "Неявка"
}

const FinanceStatisticsPage: React.FC = () => {
    const [loading, setLoading] = useState(true)

    // Фильтры
    const [startDate, setStartDate] = useState(() => {
        const d = new Date()
        d.setMonth(d.getMonth() - 3)
        return d.toISOString().split("T")[0]
    })
    const [endDate, setEndDate] = useState(() => new Date().toISOString().split("T")[0])

    type PeriodType = "day" | "week" | "month" | "quarter" | "year";

    const [period, setPeriod] = useState<PeriodType>("month");

    // Состояния для данных
    const [revenue, setRevenue] = useState<any>(null)
    const [revenueTrend, setRevenueTrend] = useState<any[]>([])
    const [averageTicket, setAverageTicket] = useState<any>(null)
    const [profitableDays, setProfitableDays] = useState<any[]>([])
    const [topCoworkings, setTopCoworkings] = useState<any[]>([])
    const [bookingStatus, setBookingStatus] = useState<any[]>([])
    const [conversion, setConversion] = useState<any>(null)
    const [monthlyRevenue, setMonthlyRevenue] = useState<any[]>([])
    const [financialSummary, setFinancialSummary] = useState<any>(null)

    const loadData = useCallback(async () => {
        setLoading(true)
        try {
            const params: PeriodDto = { startDate, endDate, period };

            // Параллельная загрузка всех данных
            const [
                revenueData,
                trendData,
                ticketData,
                daysData,
                topData,
                statusData,
                conversionData,
                monthlyData,
                summaryData
            ] = await Promise.all([
                fetchRevenueOverview(params),
                fetchRevenueTrend(params),
                fetchAverageTicket(params),
                fetchProfitableDays(params),
                fetchTopCoworkingsByRevenue({ ...params, limit: 5 } as CoworkingStatsDto),
                fetchBookingStatusStats(params),
                fetchBookingConversion(params),
                fetchMonthlyRevenue(),
                fetchFinancialSummary(params)
            ]);

            // Обновление состояний с преобразованием данных
            setRevenue(revenueData)
            setRevenueTrend(transformRevenueTrendData(trendData))
            setAverageTicket(ticketData)
            setProfitableDays(transformProfitableDaysData(daysData))
            setTopCoworkings(transformTopCoworkingsData(topData))
            setBookingStatus(transformBookingStatusData(statusData))
            setConversion(conversionData)
            setMonthlyRevenue(transformMonthlyRevenueData(monthlyData))
            setFinancialSummary(summaryData)

        } catch (error) {
            console.error("Error loading finance statistics:", error)
            // Можно добавить уведомление об ошибке
        } finally {
            setLoading(false)
        }
    }, [startDate, endDate, period])

    // Преобразование данных тренда выручки
    const transformRevenueTrendData = (data: any[]) => {
        return data.map((item: any) => ({
            period: formatPeriod(item.period),
            revenue: item.revenue,
            count: item.count || 0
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

    // Преобразование данных прибыльных дней
    const transformProfitableDaysData = (data: any[]) => {
        return data.map((item: any) => ({
            ...item,
            dayName: item.dayName || DAY_NAMES[item.dayOfWeek] || `День ${item.dayOfWeek}`,
        }))
    }

    // Преобразование данных топ коворкингов
    const transformTopCoworkingsData = (data: any[]) => {
        return data.map((item: any) => ({
            id: item.id,
            name: item.name,
            totalRevenue: item.totalRevenue || item.paymentsSum || 0,
            city: item.city || item.Location?.city || "Город не указан",
            image: item.image || item.Pictures?.[0]?.linkToPicture || null,
            bookingCount: item.bookingCount || item._count?.RentalRecords || 0
        }))
    }

    // Преобразование данных статусов аренд
    const transformBookingStatusData = (data: any[]) => {
        return data.map((item: any) => ({
            ...item,
            statusName: item.statusName || STATUS_LABELS[item.status] || item.status,
        }))
    }

    // Преобразование данных месячной выручки
    const transformMonthlyRevenueData = (data: any[]) => {
        return data.map((item: any) => ({
            period: formatPeriod(item.month || item.period),
            revenue: item.revenue,
        }))
    }

    useEffect(() => {
        loadData()
    }, [loadData])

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

    // Расчет общего количества коворкингов с выручкой
    const getTotalCoworkingsWithRevenue = () => {
        return topCoworkings.filter(cw => cw.totalRevenue > 0).length
    }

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
                    💰 Финансовая статистика
                </Typography>
            </Box>

            <DateRangeFilter
                startDate={startDate}
                endDate={endDate}
                period={period}
                onStartDateChange={setStartDate}
                onEndDateChange={setEndDate}
                onPeriodChange={(p: string) => setPeriod(p as PeriodType)}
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
                {/* Общая выручка */}
                <div style={{ flex: '1', minWidth: '200px' }}>
                    <KPICard
                        title="Общая выручка"
                        value={formatCurrency(revenue?.totalRevenue || 0)}
                        icon={<AttachMoneyIcon />}
                        color="#4caf50"
                        loading={loading}
                    />
                </div>

                {/* Средний чек */}
                <div style={{ flex: '1', minWidth: '200px' }}>
                    <KPICard
                        title="Средний чек"
                        value={formatCurrency(averageTicket?.average || 0)}
                        subtitle={`${averageTicket?.totalBookings || 0} аренд`}
                        icon={<ReceiptIcon />}
                        color="#2196f3"
                        loading={loading}
                    />
                </div>

                {/* Конверсия */}
                <div style={{ flex: '1', minWidth: '200px' }}>
                    <KPICard
                        title="Конверсия"
                        value={`${(conversion?.conversionRate || 0).toFixed(1)}%`}
                        subtitle={`${conversion?.completedBookings || 0} из ${conversion?.totalBookings || 0}`}
                        icon={<TrendingUpIcon />}
                        color="#ff9800"
                        loading={loading}
                    />
                </div>

                {/* Топ коворкингов */}
                <div style={{ flex: '1', minWidth: '200px' }}>
                    <KPICard
                        title="Топ коворкингов"
                        value={getTotalCoworkingsWithRevenue()}
                        subtitle="с выручкой"
                        icon={<CalendarTodayIcon />}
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
                {/* Левая колонка: Динамика выручки */}
                <div style={{
                    flex: '2',
                    minWidth: '500px',
                    minHeight: '400px'
                }}>
                    <ChartCard
                        title="Динамика выручки"
                        subtitle="Выручка по периодам"
                        loading={loading}
                        height={350}
                    >
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={revenueTrend}>
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis dataKey="period" />
                                <YAxis tickFormatter={(v) => `${(v / 1000).toFixed(0)}K`} />
                                <Tooltip
                                    formatter={(value: number) => [formatCurrency(value), "Выручка"]}
                                />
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
                            </LineChart>
                        </ResponsiveContainer>
                    </ChartCard>
                </div>

                {/* Правая колонка: Статусы аренд */}
                <div style={{
                    flex: '1',
                    minWidth: '300px',
                    minHeight: '400px'
                }}>
                    <ChartCard
                        title="Статусы аренд"
                        subtitle="Распределение по статусам"
                        loading={loading}
                        height={350}
                    >
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={bookingStatus}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={30}
                                    outerRadius={60}
                                    paddingAngle={5}
                                    dataKey="count"
                                    nameKey="statusName"
                                    label={(entry: any) =>
                                        `${entry.statusName}: ${(entry.percentage || 0).toFixed(0)}%`
                                    }
                                >
                                    {bookingStatus.map((_, index) => (
                                        <Cell
                                            key={`cell-${index}`}
                                            fill={COLORS[index % COLORS.length]}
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
                    marginBottom: '32px'
                }}
            >
                {/* Левая колонка: Выручка по дням недели */}
                <div style={{
                    flex: '1',
                    minWidth: '400px',
                    minHeight: '350px'
                }}>
                    <ChartCard
                        title="Выручка по дням недели"
                        subtitle="Самые прибыльные дни"
                        loading={loading}
                        height={300}
                    >
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={profitableDays} layout="vertical">
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis
                                    type="number"
                                    tickFormatter={(v) => `${(v / 1000).toFixed(0)}K`}
                                />
                                <YAxis dataKey="dayName" type="category" width={100} />
                                <Tooltip
                                    formatter={(value: number) => [formatCurrency(value), "Выручка"]}
                                />
                                <Bar
                                    dataKey="revenue"
                                    fill="#2196f3"
                                    radius={[0, 4, 4, 0]}
                                />
                            </BarChart>
                        </ResponsiveContainer>
                    </ChartCard>
                </div>

                {/* Правая колонка: Топ коворкингов */}
                <div style={{
                    flex: '1',
                    minWidth: '400px',
                    minHeight: '350px'
                }}>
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
                </div>
            </div>

            {/* Monthly Revenue */}
            {monthlyRevenue.length > 0 && (
                <div style={{ marginTop: '16px' }}>
                    <ChartCard
                        title="Выручка по месяцам"
                        subtitle="Исторические данные"
                        loading={loading}
                        height={300}
                    >
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={monthlyRevenue}>
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis dataKey="period" />
                                <YAxis tickFormatter={(v) => `${(v / 1000).toFixed(0)}K`} />
                                <Tooltip
                                    formatter={(value: number) => [formatCurrency(value), "Выручка"]}
                                />
                                <Bar
                                    dataKey="revenue"
                                    name="Выручка"
                                    fill="#4caf50"
                                    radius={[4, 4, 0, 0]}
                                />
                            </BarChart>
                        </ResponsiveContainer>
                    </ChartCard>
                </div>
            )}
        </Container>
    )
}

export default FinanceStatisticsPage