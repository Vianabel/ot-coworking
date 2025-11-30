"use client"

import { Link } from "react-router-dom";
import type React from "react"
import { useState, useEffect } from "react"
import { Container, Typography, Box, Button, Tabs, Tab, Chip } from "@mui/material"
import ArrowBackIcon from "@mui/icons-material/ArrowBack"
import BusinessIcon from "@mui/icons-material/Business"
import AttachMoneyIcon from "@mui/icons-material/AttachMoney"
import StarIcon from "@mui/icons-material/Star"
import FavoriteIcon from "@mui/icons-material/Favorite"
import PictureAsPdfIcon from "@mui/icons-material/PictureAsPdf"
import TableChartIcon from "@mui/icons-material/TableChart"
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
import {
    fetchCoworkingsByBookings,
    fetchCoworkingsByRevenue,
    fetchCoworkingsByRating,
    fetchCoworkingsByFavorites,
    fetchTimeOccupancy,
    fetchCoworkingsSummary,
} from "../../../api/statistics"

import {CoworkingRatingDto, CoworkingStatsDto, PeriodDto, TimeOccupancyDto} from "types/statistics"

import pdfMake from "pdfmake/build/pdfmake";
import pdfFonts from "pdfmake/build/vfs_fonts";

// нужно связать pdfMake с виртуальными шрифтами
(pdfMake as any).vfs = (pdfFonts as any).vfs;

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

const CoworkingsStatisticsPage: React.FC = () => {
    const [loading, setLoading] = useState(false)
    const [exportLoading, setExportLoading] = useState(false)
    const [tabValue, setTabValue] = useState(0)

    // Состояния для данных
    const [byBookings, setByBookings] = useState<any[]>([])
    const [byRevenue, setByRevenue] = useState<any[]>([])
    const [byRating, setByRating] = useState<any[]>([])
    const [byFavorites, setByFavorites] = useState<any[]>([])
    const [timeOccupancy, setTimeOccupancy] = useState<any[]>([])
    const [summary, setSummary] = useState<any>(null)

    const [startDate, setStartDate] = useState(() => {
        const d = new Date()
        d.setMonth(d.getMonth() - 3)
        return d.toISOString().split("T")[0]
    })
    const [endDate, setEndDate] = useState(() => new Date().toISOString().split("T")[0])
    type PeriodType = "day" | "week" | "month" | "quarter" | "year";
    const [period, setPeriod] = useState<PeriodType>("month");

    // Функция загрузки данных
    const loadData = async () => {
        setLoading(true)
        try {
            // Параметры для методов, использующих CoworkingStatsDto
            const statsParams: CoworkingStatsDto = {
                startDate,
                endDate,
                period: period as "day" | "week" | "month" | "quarter",
                limit: 10,
                sort: "desc"
            }

            // Параметры для рейтинга (CoworkingRatingDto)
            const ratingParams: CoworkingRatingDto = {
                startDate,
                endDate,
                period: period as "day" | "week" | "month" | "quarter",
                limit: 10,
                minReviews: 1,
                activeOnly: true
            }

            // Параметры для occupancy (TimeOccupancyDto)
            const timeOccupancyParams: TimeOccupancyDto = {
                startDate,
                endDate,
                period: period as "day" | "week" | "month" | "quarter",
                asPercentage: true,
                byHour: true
            }

            // Summary params (PeriodDto)
            const summaryParams: PeriodDto = {
                startDate,
                endDate,
                period: period as "day" | "week" | "month" | "quarter"
            }

            // Параллельная загрузка всех данных с правильными параметрами
            const [
                bookingsData,
                revenueData,
                ratingData,
                favoritesData,
                occupancyData,
                summaryData
            ] = await Promise.all([
                fetchCoworkingsByBookings(statsParams),
                fetchCoworkingsByRevenue(statsParams),
                fetchCoworkingsByRating(ratingParams),
                fetchCoworkingsByFavorites(statsParams),
                fetchTimeOccupancy(timeOccupancyParams),
                fetchCoworkingsSummary(summaryParams)
            ])

            // Обновление состояний с добавлением рангов
            setByBookings(bookingsData.map((item: any, index: number) => ({ ...item, rank: index + 1 })))
            setByRevenue(revenueData.map((item: any, index: number) => ({ ...item, rank: index + 1 })))
            setByRating(ratingData.map((item: any, index: number) => ({ ...item, rank: index + 1 })))
            setByFavorites(favoritesData.map((item: any, index: number) => ({ ...item, rank: index + 1 })))
            setTimeOccupancy(transformTimeOccupancyData(occupancyData))
            setSummary(summaryData)

        } catch (error) {
            console.error("Ошибка загрузки данных:", error)
        } finally {
            setLoading(false)
        }
    }

    // Преобразование данных загрузки по времени
    const transformTimeOccupancyData = (data: any[]) => {
        return data.map((item, index) => ({
            ...item,
            hour: index + 1,
            hourLabel: item.timeSlot,
            percentage: item.percentage || item.count
        }))
    }

    // Загрузка данных при монтировании и изменении фильтров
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

    // Форматирование для PDF (без символа валюты)
    const formatCurrencyForPDF = (value: number) => {
        return new Intl.NumberFormat("ru-RU", {
            maximumFractionDigits: 0,
        }).format(value) + " ₽"
    }

    // Расчет общих показателей для KPI карточек
    const totalRevenue = byRevenue.reduce((sum, cw) => sum + (cw.totalRevenue || 0), 0)
    const averageRating = byRating.length > 0
        ? byRating.reduce((sum, cw) => sum + (cw.avgRating || 0), 0) / byRating.length
        : 0
    const totalFavorites = byFavorites.reduce((sum, cw) => sum + (cw.favoritesCount || cw.userFavorite || 0), 0)
    const totalCoworkings = summary?.overallStats?.totalCoworkings || byBookings.length

    // Функция для экспорта в PDF
    const exportToPDF = async () => {
        setExportLoading(true)
        try {
            const documentDefinition = {
                pageSize: 'A4',
                pageMargins: [40, 60, 40, 60],
                content: [
                    // Заголовок
                    {
                        text: 'Статистика коворкингов',
                        style: 'header',
                        alignment: 'center',
                        margin: [0, 0, 0, 10]
                    },
                    // Период отчета
                    {
                        text: `Период: ${new Date(startDate).toLocaleDateString('ru-RU')} - ${new Date(endDate).toLocaleDateString('ru-RU')}`,
                        style: 'subheader',
                        alignment: 'center',
                        margin: [0, 0, 0, 20]
                    },
                    // Ключевые показатели
                    {
                        text: 'Ключевые показатели',
                        style: 'sectionHeader',
                        margin: [0, 0, 0, 10]
                    },
                    {
                        table: {
                            headerRows: 1,
                            widths: ['*', '*'],
                            body: [
                                [
                                    { text: 'Показатель', style: 'tableHeader' },
                                    { text: 'Значение', style: 'tableHeader' }
                                ],
                                [
                                    'Всего коворкингов',
                                    totalCoworkings.toString()
                                ],
                                [
                                    'Общая выручка',
                                    formatCurrencyForPDF(totalRevenue)
                                ],
                                [
                                    'Средний рейтинг',
                                    `${averageRating.toFixed(1)} ⭐`
                                ],
                                [
                                    'В избранном (всего)',
                                    totalFavorites.toString()
                                ]
                            ]
                        },
                        layout: {
                            fillColor: function (rowIndex: number) {
                                return rowIndex === 0 ? '#2196f3' : null;
                            }
                        },
                        margin: [0, 0, 0, 20]
                    },
                    // Топ по арендам
                    ...(byBookings.length > 0 ? [
                        {
                            text: 'Топ коворкингов по арендам',
                            style: 'sectionHeader',
                            margin: [0, 0, 0, 10]
                        },
                        {
                            table: {
                                headerRows: 1,
                                widths: ['auto', '*', 'auto', 'auto', 'auto', 'auto', 'auto'],
                                body: [
                                    [
                                        { text: 'Место', style: 'tableHeader' },
                                        { text: 'Название', style: 'tableHeader' },
                                        { text: 'Город', style: 'tableHeader' },
                                        { text: 'Категория', style: 'tableHeader' },
                                        { text: 'Аренды', style: 'tableHeader' },
                                        { text: 'Выручка', style: 'tableHeader' },
                                        { text: 'Рейтинг', style: 'tableHeader' }
                                    ],
                                    ...byBookings.map((cw, index) => [
                                        (index + 1).toString(),
                                        cw.name || "Без названия",
                                        cw.city || "Город не указан",
                                        cw.category || "—",
                                        (cw.totalBookings || 0).toString(),
                                        formatCurrencyForPDF(cw.totalRevenue || 0),
                                        (cw.avgRating?.toFixed(1) || "—")
                                    ])
                                ]
                            },
                            layout: {
                                fillColor: function (rowIndex: number) {
                                    return rowIndex === 0 ? '#4caf50' : null;
                                }
                            },
                            margin: [0, 0, 0, 20]
                        }
                    ] : []),
                    // Топ по выручке
                    ...(byRevenue.length > 0 ? [
                        {
                            text: 'Топ коворкингов по выручке',
                            style: 'sectionHeader',
                            margin: [0, 0, 0, 10]
                        },
                        {
                            table: {
                                headerRows: 1,
                                widths: ['auto', '*', 'auto', 'auto', 'auto', 'auto'],
                                body: [
                                    [
                                        { text: 'Место', style: 'tableHeader' },
                                        { text: 'Название', style: 'tableHeader' },
                                        { text: 'Город', style: 'tableHeader' },
                                        { text: 'Выручка', style: 'tableHeader' },
                                        { text: 'Аренды', style: 'tableHeader' },
                                        { text: 'Рейтинг', style: 'tableHeader' }
                                    ],
                                    ...byRevenue.map((cw, index) => [
                                        (index + 1).toString(),
                                        cw.name || "Без названия",
                                        cw.city || "Город не указан",
                                        formatCurrencyForPDF(cw.totalRevenue || 0),
                                        (cw.totalBookings || 0).toString(),
                                        (cw.avgRating?.toFixed(1) || "—")
                                    ])
                                ]
                            },
                            layout: {
                                fillColor: function (rowIndex: number) {
                                    return rowIndex === 0 ? '#ff9800' : null;
                                }
                            },
                            margin: [0, 0, 0, 20]
                        }
                    ] : []),
                    // Топ по рейтингу
                    ...(byRating.length > 0 ? [
                        {
                            text: 'Топ коворкингов по рейтингу',
                            style: 'sectionHeader',
                            margin: [0, 0, 0, 10]
                        },
                        {
                            table: {
                                headerRows: 1,
                                widths: ['auto', '*', 'auto', 'auto', 'auto', 'auto'],
                                body: [
                                    [
                                        { text: 'Место', style: 'tableHeader' },
                                        { text: 'Название', style: 'tableHeader' },
                                        { text: 'Город', style: 'tableHeader' },
                                        { text: 'Рейтинг', style: 'tableHeader' },
                                        { text: 'Отзывов', style: 'tableHeader' },
                                        { text: 'Аренды', style: 'tableHeader' }
                                    ],
                                    ...byRating.map((cw, index) => [
                                        (index + 1).toString(),
                                        cw.name || "Без названия",
                                        cw.city || "Город не указан",
                                        (cw.avgRating?.toFixed(1) || "—"),
                                        (cw.reviewsCount || 0).toString(),
                                        (cw.totalBookings || 0).toString()
                                    ])
                                ]
                            },
                            layout: {
                                fillColor: function (rowIndex: number) {
                                    return rowIndex === 0 ? '#9c27b0' : null;
                                }
                            },
                            margin: [0, 0, 0, 20]
                        }
                    ] : []),
                    // Загрузка по часам
                    ...(timeOccupancy.length > 0 ? [
                        {
                            text: 'Загрузка по часам',
                            style: 'sectionHeader',
                            margin: [0, 0, 0, 10]
                        },
                        {
                            table: {
                                headerRows: 1,
                                widths: ['*', '*'],
                                body: [
                                    [
                                        { text: 'Время', style: 'tableHeader' },
                                        { text: 'Загрузка (%)', style: 'tableHeader' }
                                    ],
                                    ...timeOccupancy.map(item => [
                                        item.hourLabel || "—",
                                        `${(item.percentage?.toFixed(1) || 0)}%`
                                    ])
                                ]
                            },
                            layout: {
                                fillColor: function (rowIndex: number) {
                                    return rowIndex === 0 ? '#f44336' : null;
                                }
                            },
                            margin: [0, 0, 0, 20]
                        }
                    ] : [])
                ],
                styles: {
                    header: {
                        fontSize: 20,
                        bold: true,
                        color: '#2c3e50'
                    },
                    subheader: {
                        fontSize: 14,
                        color: '#7f8c8d'
                    },
                    sectionHeader: {
                        fontSize: 16,
                        bold: true,
                        color: '#34495e',
                        margin: [0, 10, 0, 5]
                    },
                    tableHeader: {
                        bold: true,
                        fontSize: 12,
                        color: 'white'
                    }
                },
                defaultStyle: {
                    fontSize: 10,
                    lineHeight: 1.3
                }
            };

            // Создаем и скачиваем PDF
            pdfMake.createPdf(documentDefinition as any).download(`coworkings-report-${new Date().toISOString().split('T')[0]}.pdf`);

        } catch (error) {
            console.error("Error generating PDF:", error)
        } finally {
            setExportLoading(false)
        }
    }

    // Функция для экспорта в CSV
    const exportToCSV = () => {
        setExportLoading(true)
        try {
            // Создаем CSV содержимое
            let csvContent = "data:text/csv;charset=utf-8,\uFEFF"

            // Заголовок
            csvContent += "Статистика коворкингов\r\n"
            csvContent += `Период: ${startDate} - ${endDate}\r\n\r\n`

            // Ключевые показатели
            csvContent += "Ключевые показатели\r\n"
            csvContent += "Показатель;Значение\r\n"
            csvContent += `Всего коворкингов;${totalCoworkings}\r\n`
            csvContent += `Общая выручка;${totalRevenue}\r\n`
            csvContent += `Средний рейтинг;${averageRating.toFixed(1)}\r\n`
            csvContent += `В избранном (всего);${totalFavorites}\r\n\r\n`

            // Топ по арендам
            csvContent += "Топ коворкингов по арендам\r\n"
            csvContent += "Место;Название;Город;Категория;Аренды;Выручка;Рейтинг\r\n"
            byBookings.forEach((cw, index) => {
                csvContent += `${index + 1};${cw.name || "Без названия"};${cw.city || "Город не указан"};${cw.category || "—"};${cw.totalBookings || 0};${cw.totalRevenue || 0};${cw.avgRating?.toFixed(1) || "—"}\r\n`
            })
            csvContent += "\r\n"

            // Топ по выручке
            csvContent += "Топ коворкингов по выручке\r\n"
            csvContent += "Место;Название;Город;Выручка;Аренды;Рейтинг\r\n"
            byRevenue.forEach((cw, index) => {
                csvContent += `${index + 1};${cw.name || "Без названия"};${cw.city || "Город не указан"};${cw.totalRevenue || 0};${cw.totalBookings || 0};${cw.avgRating?.toFixed(1) || "—"}\r\n`
            })
            csvContent += "\r\n"

            // Топ по рейтингу
            csvContent += "Топ коворкингов по рейтингу\r\n"
            csvContent += "Место;Название;Город;Рейтинг;Отзывов;Аренды\r\n"
            byRating.forEach((cw, index) => {
                csvContent += `${index + 1};${cw.name || "Без названия"};${cw.city || "Город не указан"};${cw.avgRating?.toFixed(1) || "—"};${cw.reviewsCount || 0};${cw.totalBookings || 0}\r\n`
            })
            csvContent += "\r\n"

            // Загрузка по часам
            csvContent += "Загрузка по часам\r\n"
            csvContent += "Время;Загрузка (%)\r\n"
            timeOccupancy.forEach(item => {
                csvContent += `${item.hourLabel || "—"};${item.percentage?.toFixed(1) || 0}\r\n`
            })

            // Создаем ссылку для скачивания
            const encodedUri = encodeURI(csvContent)
            const link = document.createElement("a")
            link.setAttribute("href", encodedUri)
            link.setAttribute("download", `coworkings-report-${new Date().toISOString().split('T')[0]}.csv`)
            document.body.appendChild(link)
            link.click()
            document.body.removeChild(link)

        } catch (error) {
            console.error("Error generating CSV:", error)
        } finally {
            setExportLoading(false)
        }
    }

    const tableColumns = [
        { id: "rank", label: "#", minWidth: 50 },
        { id: "name", label: "Название", minWidth: 200 },
        { id: "city", label: "Город", minWidth: 100 },
        { id: "category", label: "Категория", minWidth: 120 },
        {
            id: "totalBookings",
            label: "Аренд",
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

    // Данные для scatter chart (корреляция аренд и выручки)
    const scatterData = byBookings.map((cw) => ({
        name: cw.name,
        bookings: cw.totalBookings,
        revenue: cw.totalRevenue,
        rating: cw.avgRating || 3,
    }))

    // Данные для radar chart (сравнение топ-5 коворкингов)
    const radarData = byBookings.slice(0, 5).map((cw) => {
        const maxBookings = Math.max(...byBookings.map((c) => c.totalBookings))
        const maxRevenue = Math.max(...byRevenue.map((c) => c.totalRevenue))
        const maxFavorites = Math.max(...byFavorites.map((c) => c.userFavorite || c.favoritesCount || 1))

        return {
            name: cw.name.substring(0, 15),
            bookings: (cw.totalBookings / maxBookings) * 100,
            revenue: (cw.totalRevenue / maxRevenue) * 100,
            rating: (cw.avgRating || 0) * 20, // Приводим к шкале 0-100
            favorites: ((cw.userFavorite || cw.favoritesCount || 0) / maxFavorites) * 100,
        }
    })

    return (
        <Container maxWidth="xl" sx={{ mt: 4, mb: 4 }}>
            <Box sx={{ mb: 3 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                        <Link to="/admin/statistics" style={{ textDecoration: "none" }}>
                            <Button
                                startIcon={<ArrowBackIcon />}
                                variant="outlined"
                            >
                                Назад
                            </Button>
                        </Link>
                        <Typography variant="h4" fontWeight={700}>
                            🏢 Статистика коворкингов
                        </Typography>
                    </Box>

                    <Box sx={{ display: 'flex', gap: 1 }}>
                        <Button
                            variant="contained"
                            color="primary"
                            startIcon={<PictureAsPdfIcon />}
                            onClick={exportToPDF}
                            disabled={loading || exportLoading}
                            size="small"
                        >
                            PDF отчёт
                        </Button>
                        <Button
                            variant="contained"
                            color="success"
                            startIcon={<TableChartIcon />}
                            onClick={exportToCSV}
                            disabled={loading || exportLoading}
                            size="small"
                        >
                            Экспорт в CSV
                        </Button>
                    </Box>
                </Box>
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
                {/* Всего коворкингов */}
                <div style={{ flex: '1', minWidth: '200px' }}>
                    <KPICard
                        title="Всего коворкингов"
                        value={totalCoworkings}
                        icon={<BusinessIcon />}
                        color="#2196f3"
                        loading={loading}
                    />
                </div>

                {/* Общая выручка */}
                <div style={{ flex: '1', minWidth: '200px' }}>
                    <KPICard
                        title="Общая выручка"
                        value={formatCurrency(totalRevenue)}
                        icon={<AttachMoneyIcon />}
                        color="#4caf50"
                        loading={loading}
                    />
                </div>

                {/* Средний рейтинг */}
                <div style={{ flex: '1', minWidth: '200px' }}>
                    <KPICard
                        title="Средний рейтинг"
                        value={`${averageRating.toFixed(1)} ⭐`}
                        icon={<StarIcon />}
                        color="#ff9800"
                        loading={loading}
                    />
                </div>

                {/* В избранном (всего) */}
                <div style={{ flex: '1', minWidth: '200px' }}>
                    <KPICard
                        title="В избранном (всего)"
                        value={totalFavorites}
                        icon={<FavoriteIcon />}
                        color="#f44336"
                        loading={loading}
                    />
                </div>
            </div>

            <Box sx={{ borderBottom: 1, borderColor: "divider", mb: 2 }}>
                <Tabs value={tabValue} onChange={(_, v) => setTabValue(v)}>
                    <Tab label="Сравнение" />
                    <Tab label="По арендам" />
                    <Tab label="По выручке" />
                    <Tab label="По рейтингу" />
                </Tabs>
            </Box>

            <TabPanel value={tabValue} index={0}>
                {/* Charts Row 1 */}
                <div
                    style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: '24px',
                        marginBottom: '62px'
                    }}
                >
                    {/* Левая колонка: Корреляция */}
                    <div style={{
                        flex: '1',
                        minWidth: '400px',
                        minHeight: '400px'
                    }}>
                        <ChartCard
                            title="Корреляция: Аренды vs Выручка"
                            subtitle="Размер точки = рейтинг"
                            loading={loading}
                            height={350}
                        >
                            <ResponsiveContainer width="100%" height="100%">
                                <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                                    <CartesianGrid strokeDasharray="3 3" />
                                    <XAxis dataKey="bookings" type="number" name="Аренды" />
                                    <YAxis
                                        dataKey="revenue"
                                        type="number"
                                        name="Выручка"
                                        tickFormatter={(v) => `${(v / 1000).toFixed(0)}K`}
                                    />
                                    <ZAxis dataKey="rating" range={[50, 400]} name="Рейтинг" />
                                    <Tooltip />
                                    <Scatter
                                        data={scatterData}
                                        fill="#2196f3"
                                        fillOpacity={0.6}
                                    />
                                </ScatterChart>
                            </ResponsiveContainer>
                        </ChartCard>
                    </div>

                    {/* Правая колонка: Сравнение показателей */}
                    <div style={{
                        flex: '1',
                        minWidth: '400px',
                        minHeight: '400px'
                    }}>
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
                                    <Radar
                                        name="Аренды"
                                        dataKey="bookings"
                                        stroke="#2196f3"
                                        fill="#2196f3"
                                        fillOpacity={0.3}
                                    />
                                    <Radar
                                        name="Выручка"
                                        dataKey="revenue"
                                        stroke="#4caf50"
                                        fill="#4caf50"
                                        fillOpacity={0.3}
                                    />
                                    <Radar
                                        name="Рейтинг"
                                        dataKey="rating"
                                        stroke="#ff9800"
                                        fill="#ff9800"
                                        fillOpacity={0.3}
                                    />
                                    <Legend />
                                </RadarChart>
                            </ResponsiveContainer>
                        </ChartCard>
                    </div>
                </div>

                {/* Загрузка по часам */}
                <div style={{ marginTop: '16px' }}>
                    <ChartCard
                        title="Загрузка по часам"
                        subtitle="Процент аренд по времени суток"
                        loading={loading}
                        height={300}
                    >
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={timeOccupancy}>
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis dataKey="hourLabel" />
                                <YAxis tickFormatter={(v) => `${v}%`} />
                                <Tooltip
                                    formatter={(v: number) => [`${v.toFixed(1)}%`, "Загрузка"]}
                                />
                                <Bar
                                    dataKey="percentage"
                                    fill="#9c27b0"
                                    radius={[4, 4, 0, 0]}
                                />
                            </BarChart>
                        </ResponsiveContainer>
                    </ChartCard>
                </div>
            </TabPanel>

            <TabPanel value={tabValue} index={1}>
                <div
                    style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: '24px'
                    }}
                >
                    {/* Левая колонка: График */}
                    <div style={{
                        flex: '1',
                        minWidth: '400px',
                        minHeight: '450px'
                    }}>
                        <ChartCard title="Топ-10 по арендам" loading={loading} height={400}>
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={byBookings.slice(0, 10)} layout="vertical">
                                    <CartesianGrid strokeDasharray="3 3" />
                                    <XAxis type="number" />
                                    <YAxis dataKey="name" type="category" width={150} />
                                    <Tooltip />
                                    <Bar
                                        dataKey="totalBookings"
                                        name="Аренды"
                                        fill="#2196f3"
                                        radius={[0, 4, 4, 0]}
                                    />
                                </BarChart>
                            </ResponsiveContainer>
                        </ChartCard>
                    </div>

                    {/* Правая колонка: Таблица */}
                    <div style={{
                        flex: '1',
                        minWidth: '400px',
                        minHeight: '450px'
                    }}>
                        <DataTable
                            title="Рейтинг по арендам"
                            columns={tableColumns}
                            rows={byBookings}
                            loading={loading}
                        />
                    </div>
                </div>
            </TabPanel>

            <TabPanel value={tabValue} index={2}>
                <div
                    style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: '24px'
                    }}
                >
                    {/* Левая колонка: График */}
                    <div style={{
                        flex: '1',
                        minWidth: '400px',
                        minHeight: '450px'
                    }}>
                        <ChartCard title="Топ-10 по выручке" loading={loading} height={400}>
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={byRevenue.slice(0, 10)} layout="vertical">
                                    <CartesianGrid strokeDasharray="3 3" />
                                    <XAxis
                                        type="number"
                                        tickFormatter={(v) => `${(v / 1000).toFixed(0)}K`}
                                    />
                                    <YAxis dataKey="name" type="category" width={150} />
                                    <Tooltip
                                        formatter={(v: number) => [formatCurrency(v), "Выручка"]}
                                    />
                                    <Bar
                                        dataKey="totalRevenue"
                                        name="Выручка"
                                        fill="#4caf50"
                                        radius={[0, 4, 4, 0]}
                                    />
                                </BarChart>
                            </ResponsiveContainer>
                        </ChartCard>
                    </div>

                    {/* Правая колонка: Таблица */}
                    <div style={{
                        flex: '1',
                        minWidth: '400px',
                        minHeight: '450px'
                    }}>
                        <DataTable
                            title="Рейтинг по выручке"
                            columns={tableColumns}
                            rows={byRevenue}
                            loading={loading}
                        />
                    </div>
                </div>
            </TabPanel>

            <TabPanel value={tabValue} index={3}>
                <div
                    style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: '24px'
                    }}
                >
                    {/* Левая колонка: График */}
                    <div style={{
                        flex: '1',
                        minWidth: '400px',
                        minHeight: '450px'
                    }}>
                        <ChartCard title="Топ-10 по рейтингу" loading={loading} height={400}>
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={byRating.slice(0, 10)} layout="vertical">
                                    <CartesianGrid strokeDasharray="3 3" />
                                    <XAxis type="number" domain={[0, 5]} />
                                    <YAxis dataKey="name" type="category" width={150} />
                                    <Tooltip formatter={(v: number) => [v.toFixed(2), "Рейтинг"]} />
                                    <Bar
                                        dataKey="avgRating"
                                        name="Рейтинг"
                                        fill="#ff9800"
                                        radius={[0, 4, 4, 0]}
                                    />
                                </BarChart>
                            </ResponsiveContainer>
                        </ChartCard>
                    </div>

                    {/* Правая колонка: Таблица */}
                    <div style={{
                        flex: '1',
                        minWidth: '400px',
                        minHeight: '450px'
                    }}>
                        <DataTable
                            title="Рейтинг по оценкам"
                            columns={tableColumns}
                            rows={byRating}
                            loading={loading}
                        />
                    </div>
                </div>
            </TabPanel>
        </Container>
    )
}

export default CoworkingsStatisticsPage