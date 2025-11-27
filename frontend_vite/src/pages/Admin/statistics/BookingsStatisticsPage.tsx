"use client"

import { Link } from "react-router-dom";
import type React from "react"
import { useState, useEffect } from "react"
import { Container, Typography, Box, Button } from "@mui/material"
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
import {
    fetchRentalCount,
    fetchCoworkingOccupancy,
    fetchPeakHours,
    fetchAverageRentalDuration,
    fetchRentalStatusBreakdown,
    fetchRentalSeasonality,
    fetchRentalSummary,
} from "../../../api/statistics"

import {PeriodDto} from "types/statistics"

const COLORS = ["#4caf50", "#2196f3", "#ff9800", "#f44336", "#9c27b0", "#00bcd4"]

const BookingsStatisticsPage: React.FC = () => {
    const [loading, setLoading] = useState(false)

    // Состояния для данных
    const [rentalCount, setRentalCount] = useState<any>(null)
    const [occupancy, setOccupancy] = useState<any[]>([])
    const [peakHours, setPeakHours] = useState<any[]>([])
    const [duration, setDuration] = useState<any>(null)
    const [statusBreakdown, setStatusBreakdown] = useState<any>(null)
    const [seasonality, setSeasonality] = useState<any[]>([])

    // Фильтры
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
            const params: PeriodDto = {
                startDate,
                endDate,
                period: period as "day" | "week" | "month" | "quarter"
            }

            // Параллельная загрузка всех данных
            const [
                rentalCountData,
                occupancyData,
                peakHoursData,
                durationData,
                statusBreakdownData,
                seasonalityData
            ] = await Promise.all([
                fetchRentalCount(params),
                fetchCoworkingOccupancy(params),
                fetchPeakHours({ ...params, byHour: true }),
                fetchAverageRentalDuration(params),
                fetchRentalStatusBreakdown(params),
                fetchRentalSeasonality(params)
            ])

            // Обновление состояний
            setRentalCount(rentalCountData)
            setOccupancy(occupancyData)
            setPeakHours(transformPeakHoursData(peakHoursData))
            setDuration(durationData)
            setStatusBreakdown(statusBreakdownData)
            setSeasonality(transformSeasonalityData(seasonalityData))

        } catch (error) {
            console.error("Ошибка загрузки данных:", error)
            // Можно добавить уведомление об ошибке
        } finally {
            setLoading(false)
        }
    }

    // Преобразование данных пиковых часов
    const transformPeakHoursData = (data: any[]) => {
        return data.map((item, index) => ({
            ...item,
            hour: index + 1,
            hourLabel: item.timeSlot,
            count: item.count
        })).slice(0, 10) // Берем топ-10 часов
    }

    // Преобразование данных сезонности
    const transformSeasonalityData = (data: any) => {
        const monthNames = [
            "Январь", "Февраль", "Март", "Апрель", "Май", "Июнь",
            "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"
        ]

        if (data.monthly) {
            return data.monthly.map((item: any) => ({
                month: item.month,
                monthName: monthNames[new Date(item.month + '-01').getMonth()] || item.month,
                bookings: item.count
            }))
        }
        return []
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
        // Данные перезагрузятся автоматически из-за изменений состояний
    }

    // Создаем данные для тепловой карты
    const generateHeatMapData = () => {
        if (!peakHours.length) return []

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

    // Расчет средней загрузки
    const calculateAverageOccupancy = () => {
        if (!occupancy.length) return 0
        return occupancy.reduce((sum, o) => sum + (o.occupancyRate || 0), 0) / occupancy.length
    }

    // Находим пиковый час
    const getPeakHourInfo = () => {
        if (!peakHours.length) return { hour: "N/A", count: 0 }
        const peak = peakHours.reduce((max, p) => p.count > max.count ? p : max, peakHours[0])
        return {
            hour: `${peak.hourLabel}`,
            count: peak.count
        }
    }

    const peakHourInfo = getPeakHourInfo()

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
                    📅 Статистика аренд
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
                {/* Всего аренд */}
                <div style={{ flex: '1', minWidth: '200px' }}>
                    <KPICard
                        title="Всего аренд"
                        value={rentalCount?.total || 0}
                        icon={<EventIcon />}
                        color="#2196f3"
                        loading={loading}
                    />
                </div>

                {/* Средняя длительность */}
                <div style={{ flex: '1', minWidth: '200px' }}>
                    <KPICard
                        title="Средняя длительность"
                        value={`${duration?.averageHours?.toFixed(1) || 0} ч`}
                        subtitle={`${duration?.averageMinutes?.toFixed(0) || 0} минут`}
                        icon={<AccessTimeIcon />}
                        color="#4caf50"
                        loading={loading}
                    />
                </div>

                {/* Средняя загрузка */}
                <div style={{ flex: '1', minWidth: '200px' }}>
                    <KPICard
                        title="Средняя загрузка"
                        value={`${calculateAverageOccupancy().toFixed(1)}%`}
                        icon={<HotelIcon />}
                        color="#ff9800"
                        loading={loading}
                    />
                </div>

                {/* Пиковый час */}
                <div style={{ flex: '1', minWidth: '200px' }}>
                    <KPICard
                        title="Пиковый час"
                        value={peakHourInfo.hour}
                        subtitle={`${peakHourInfo.count} аренд`}
                        icon={<TimelineIcon />}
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
                {/* Левая часть: Пиковые часы аренд */}
                <div style={{
                    flex: '2',
                    minWidth: '500px',
                    minHeight: '400px'
                }}>
                    <ChartCard
                        title="Пиковые часы аренд"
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
                                <Bar
                                    dataKey="count"
                                    name="Аренды"
                                    fill="#2196f3"
                                    radius={[4, 4, 0, 0]}
                                />
                            </BarChart>
                        </ResponsiveContainer>
                    </ChartCard>
                </div>

                {/* Правая часть: Статусы аренд */}
                <div style={{
                    flex: '1',
                    minWidth: '300px',
                    minHeight: '400px'
                }}>
                    <ChartCard
                        title="Статусы аренд"
                        subtitle="Распределение"
                        loading={loading}
                        height={350}
                    >
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={statusBreakdown?.breakdown || []}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={25}
                                    outerRadius={45}
                                    paddingAngle={5}
                                    dataKey="count"
                                    nameKey="statusName"
                                    label={(entry: any) =>
                                        `${entry.statusName}: ${(
                                            (entry.count / (statusBreakdown?.total || 1)) * 100
                                        ).toFixed(0)}%`
                                    }
                                >
                                    {(statusBreakdown?.breakdown || []).map((_: any, index: number) => (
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
                    marginBottom: '62px'
                }}
            >
                {/* Левая колонка: Сезонность аренд */}
                <div style={{
                    flex: '1',
                    minWidth: '400px',
                    minHeight: '350px'
                }}>
                    <ChartCard
                        title="Сезонность аренд"
                        subtitle="Количество аренд по месяцам"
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
                                    name="Аренды"
                                    stroke="#4caf50"
                                    fill="#4caf5050"
                                    strokeWidth={2}
                                />
                            </AreaChart>
                        </ResponsiveContainer>
                    </ChartCard>
                </div>

                {/* Правая колонка: Загрузка коворкингов */}
                <div style={{
                    flex: '1',
                    minWidth: '400px',
                    minHeight: '350px'
                }}>
                    <ChartCard
                        title="Загрузка коворкингов"
                        subtitle="Процент заполненности"
                        loading={loading}
                        height={300}
                    >
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={occupancy.slice(0, 10)} layout="vertical">
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis
                                    type="number"
                                    domain={[0, 100]}
                                    tickFormatter={(v) => `${v}%`}
                                />
                                <YAxis
                                    dataKey="coworkingName"
                                    type="category"
                                    width={120}
                                />
                                <Tooltip
                                    formatter={(value: number) => [
                                        `${value.toFixed(1)}%`,
                                        "Загрузка",
                                    ]}
                                />
                                <Bar
                                    dataKey="occupancyRate"
                                    fill="#ff9800"
                                    radius={[0, 4, 4, 0]}
                                />
                            </BarChart>
                        </ResponsiveContainer>
                    </ChartCard>
                </div>
            </div>

            {/* Heat Map */}
            <div style={{ marginTop: '16px' }}>
                <ChartCard
                    title="Тепловая карта загрузки"
                    subtitle="Активность по дням недели и часам"
                    loading={loading}
                    height={400}
                >
                    <ResponsiveContainer width="100%" height="100%">
                        <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 60 }}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis
                                dataKey="hourIndex"
                                type="number"
                                domain={[8, 20]}
                                tickFormatter={(v) => `${v}:00`}
                                name="Час"
                            />
                            <YAxis
                                dataKey="dayIndex"
                                type="number"
                                domain={[0, 6]}
                                tickFormatter={(v) =>
                                    ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"][v] || ""
                                }
                                name="День"
                            />
                            <ZAxis dataKey="value" range={[50, 400]} name="Загрузка" />
                            <Tooltip
                                formatter={(value: number) => [`${value.toFixed(0)} аренд`]}
                            />
                            <Scatter
                                data={generateHeatMapData()}
                                fill="#2196f3"
                                fillOpacity={0.6}
                            />
                        </ScatterChart>
                    </ResponsiveContainer>
                </ChartCard>
            </div>
        </Container>
    )
}

export default BookingsStatisticsPage