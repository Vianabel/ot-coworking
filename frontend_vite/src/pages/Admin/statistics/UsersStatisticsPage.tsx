"use client"

import { Link } from "react-router-dom";
import type React from "react"
import { useState, useEffect } from "react"
import { Container, Typography, Box, Button, Chip } from "@mui/material"
import ArrowBackIcon from "@mui/icons-material/ArrowBack"
import PersonAddIcon from "@mui/icons-material/PersonAdd"
import GroupIcon from "@mui/icons-material/Group"
import TrendingUpIcon from "@mui/icons-material/TrendingUp"
import StarIcon from "@mui/icons-material/Star"
import PictureAsPdfIcon from "@mui/icons-material/PictureAsPdf"
import TableChartIcon from "@mui/icons-material/TableChart"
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
import {
    fetchNewUsers,
    fetchActiveUsers,
    fetchTopUsersByBookings,
    fetchUserConversion,
    fetchUserSummary,
} from "../../../api/statistics"

import {UserConversionDto, UserStatsDto} from "types/statistics"

import pdfMake from "pdfmake/build/pdfmake";
import pdfFonts from "pdfmake/build/vfs_fonts";

// нужно связать pdfMake с виртуальными шрифтами
(pdfMake as any).vfs = (pdfFonts as any).vfs;

const UsersStatisticsPage: React.FC = () => {
    const [loading, setLoading] = useState(false)
    const [exportLoading, setExportLoading] = useState(false)

    // Состояния для данных
    const [newUsers, setNewUsers] = useState<any>(null)
    const [activeUsers, setActiveUsers] = useState<any>(null)
    const [topUsers, setTopUsers] = useState<any[]>([])
    const [conversion, setConversion] = useState<any>(null)
    const [userSummary, setUserSummary] = useState<any>(null)

    const [startDate, setStartDate] = useState(() => {
        const d = new Date()
        d.setMonth(d.getMonth() - 3)
        return d.toISOString().split("T")[0]
    })
    const [endDate, setEndDate] = useState(() => new Date().toISOString().split("T")[0])
    const [period, setPeriod] = useState("month")

    // Функция загрузки данных
    const loadData = async () => {
        setLoading(true)
        try {
            const params: UserStatsDto = {
                startDate,
                endDate,
                period: period as "day" | "week" | "month" | "quarter",
                minBookings: 2,
                detailed: false,
                limit: 10
            }

            const conversionParams: UserConversionDto = {
                startDate,
                endDate,
                conversionWindow: 30
            }

            // Параллельная загрузка всех данных
            const [
                newUsersData,
                activeUsersData,
                topUsersData,
                conversionData,
                summaryData
            ] = await Promise.all([
                fetchNewUsers(params),
                fetchActiveUsers(params),
                fetchTopUsersByBookings(params),
                fetchUserConversion(conversionParams),
                fetchUserSummary(params)
            ])

            // Обновление состояний
            setNewUsers(newUsersData)
            setActiveUsers(activeUsersData)
            setTopUsers(transformTopUsersData(topUsersData))
            setConversion(conversionData)
            setUserSummary(summaryData)

        } catch (error) {
            console.error("Ошибка загрузки данных пользователей:", error)
            // Можно добавить уведомление об ошибке
        } finally {
            setLoading(false)
        }
    }

    // Преобразование данных топ пользователей
    const transformTopUsersData = (data: any[]) => {
        return data.map((user: any, index: number) => ({
            rank: index + 1,
            id: user.id,
            name: user.name || "Неизвестный пользователь",
            email: user.email || "Нет email",
            totalBookings: user.totalBookings || 0,
            totalSpent: user.totalSpent || 0,
            firstBooking: user.firstBooking,
            lastBooking: user.lastBooking,
            favoriteCoworkings: user.favoriteCoworkings || []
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

    // Форматирование даты для отображения
    const formatDate = (dateString: string | null) => {
        if (!dateString) return "—"
        return new Date(dateString).toLocaleDateString("ru-RU")
    }

    // Данные для графика уровней активности
    const getActivityLevelsData = () => {
        if (!activeUsers?.activityLevels) {
            return [
                { name: "Низкая", value: 0, color: "#f44336" },
                { name: "Средняя", value: 0, color: "#ff9800" },
                { name: "Высокая", value: 0, color: "#4caf50" },
            ]
        }

        return [
            {
                name: "Низкая",
                value: activeUsers.activityLevels.low || 0,
                color: "#f44336"
            },
            {
                name: "Средняя",
                value: activeUsers.activityLevels.medium || 0,
                color: "#ff9800"
            },
            {
                name: "Высокая",
                value: activeUsers.activityLevels.high || 0,
                color: "#4caf50"
            },
        ]
    }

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
                        text: 'Статистика пользователей',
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
                                    'Новые пользователи',
                                    (newUsers?.total || 0).toString()
                                ],
                                [
                                    'Активные пользователи',
                                    (activeUsers?.total || 0).toString()
                                ],
                                [
                                    'Конверсия',
                                    `${(conversion?.conversionRate || 0).toFixed(1)}%`
                                ],
                                [
                                    'Ср. время до первой аренды',
                                    `${(conversion?.averageTimeToFirstBooking || 0).toFixed(0)} дней`
                                ]
                            ]
                        },
                        layout: {
                            fillColor: function (rowIndex: number) {
                                return rowIndex === 0 ? '#4caf50' : null;
                            }
                        },
                        margin: [0, 0, 0, 20]
                    },
                    // Уровни активности
                    ...(activeUsers?.activityLevels ? [
                        {
                            text: 'Уровни активности пользователей',
                            style: 'sectionHeader',
                            margin: [0, 0, 0, 10]
                        },
                        {
                            table: {
                                headerRows: 1,
                                widths: ['*', '*'],
                                body: [
                                    [
                                        { text: 'Уровень активности', style: 'tableHeader' },
                                        { text: 'Количество пользователей', style: 'tableHeader' }
                                    ],
                                    [
                                        'Низкая',
                                        (activeUsers.activityLevels.low || 0).toString()
                                    ],
                                    [
                                        'Средняя',
                                        (activeUsers.activityLevels.medium || 0).toString()
                                    ],
                                    [
                                        'Высокая',
                                        (activeUsers.activityLevels.high || 0).toString()
                                    ]
                                ]
                            },
                            layout: {
                                fillColor: function (rowIndex: number) {
                                    return rowIndex === 0 ? '#2196f3' : null;
                                }
                            },
                            margin: [0, 0, 0, 20]
                        }
                    ] : []),
                    // Топ пользователей
                    ...(topUsers.length > 0 ? [
                        {
                            text: 'Топ пользователей по арендам',
                            style: 'sectionHeader',
                            margin: [0, 0, 0, 10]
                        },
                        {
                            table: {
                                headerRows: 1,
                                widths: ['auto', '*', '*', 'auto', 'auto', 'auto'],
                                body: [
                                    [
                                        { text: 'Место', style: 'tableHeader' },
                                        { text: 'Имя', style: 'tableHeader' },
                                        { text: 'Email', style: 'tableHeader' },
                                        { text: 'Аренды', style: 'tableHeader' },
                                        { text: 'Потрачено', style: 'tableHeader' },
                                        { text: 'Первая аренда', style: 'tableHeader' }
                                    ],
                                    ...topUsers.map((user, index) => [
                                        (index + 1).toString(),
                                        user.name || "Неизвестный пользователь",
                                        user.email || "Нет email",
                                        user.totalBookings.toString(),
                                        formatCurrencyForPDF(user.totalSpent),
                                        formatDate(user.firstBooking)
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
                    // Динамика регистраций
                    ...(newUsers?.dailyStats?.length > 0 ? [
                        {
                            text: 'Динамика регистраций (первые 10 записей)',
                            style: 'sectionHeader',
                            margin: [0, 0, 0, 10]
                        },
                        {
                            table: {
                                headerRows: 1,
                                widths: ['*', '*', '*', '*', '*'],
                                body: [
                                    [
                                        { text: 'Дата', style: 'tableHeader' },
                                        { text: 'Всего', style: 'tableHeader' },
                                        { text: 'Активировано', style: 'tableHeader' },
                                        { text: 'Администраторы', style: 'tableHeader' },
                                        { text: 'Обычные', style: 'tableHeader' }
                                    ],
                                    ...newUsers.dailyStats.slice(0, 10).map((stat: any) => [
                                        formatDate(stat.date),
                                        (stat.total || stat.count || 0).toString(),
                                        (stat.activated || 0).toString(),
                                        (stat.administrators || 0).toString(),
                                        (stat.regular || 0).toString()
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
            pdfMake.createPdf(documentDefinition as any).download(`users-report-${new Date().toISOString().split('T')[0]}.pdf`);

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
            csvContent += "Статистика пользователей\r\n"
            csvContent += `Период: ${startDate} - ${endDate}\r\n\r\n`

            // Ключевые показатели
            csvContent += "Ключевые показатели\r\n"
            csvContent += "Показатель;Значение\r\n"
            csvContent += `Новые пользователи;${newUsers?.total || 0}\r\n`
            csvContent += `Активные пользователи;${activeUsers?.total || 0}\r\n`
            csvContent += `Конверсия;${(conversion?.conversionRate || 0).toFixed(1)}%\r\n`
            csvContent += `Ср. время до первой аренды;${(conversion?.averageTimeToFirstBooking || 0).toFixed(0)} дней\r\n\r\n`

            // Уровни активности
            csvContent += "Уровни активности пользователей\r\n"
            csvContent += "Уровень активности;Количество пользователей\r\n"
            if (activeUsers?.activityLevels) {
                csvContent += `Низкая;${activeUsers.activityLevels.low || 0}\r\n`
                csvContent += `Средняя;${activeUsers.activityLevels.medium || 0}\r\n`
                csvContent += `Высокая;${activeUsers.activityLevels.high || 0}\r\n`
            } else {
                csvContent += `Низкая;0\r\n`
                csvContent += `Средняя;0\r\n`
                csvContent += `Высокая;0\r\n`
            }
            csvContent += "\r\n"

            // Топ пользователей
            csvContent += "Топ пользователей по арендам\r\n"
            csvContent += "Место;Имя;Email;Аренды;Потрачено;Первая аренда\r\n"
            topUsers.forEach((user, index) => {
                csvContent += `${index + 1};${user.name};${user.email};${user.totalBookings};${user.totalSpent};${formatDate(user.firstBooking)}\r\n`
            })
            csvContent += "\r\n"

            // Динамика регистраций
            csvContent += "Динамика регистраций\r\n"
            csvContent += "Дата;Всего;Активировано;Администраторы;Обычные\r\n"
            newUsers?.dailyStats?.forEach((stat: any) => {
                csvContent += `${formatDate(stat.date)};${stat.total || stat.count || 0};${stat.activated || 0};${stat.administrators || 0};${stat.regular || 0}\r\n`
            })

            // Создаем ссылку для скачивания
            const encodedUri = encodeURI(csvContent)
            const link = document.createElement("a")
            link.setAttribute("href", encodedUri)
            link.setAttribute("download", `users-report-${new Date().toISOString().split('T')[0]}.csv`)
            document.body.appendChild(link)
            link.click()
            document.body.removeChild(link)

        } catch (error) {
            console.error("Error generating CSV:", error)
        } finally {
            setExportLoading(false)
        }
    }

    const activityLevelsData = getActivityLevelsData()

    // Данные для графика ежедневных регистраций
    const getDailyStatsData = () => {
        if (!newUsers?.dailyStats) return []

        return newUsers.dailyStats.map((stat: any) => ({
            date: stat.date,
            count: stat.total || stat.count || 0,
            activated: stat.activated || 0,
            administrators: stat.administrators || 0,
            regular: stat.regular || 0
        }))
    }

    const tableColumns = [
        { id: "rank", label: "#", minWidth: 50 },
        { id: "name", label: "Имя", minWidth: 150 },
        { id: "email", label: "Email", minWidth: 200 },
        {
            id: "totalBookings",
            label: "Аренд",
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
            label: "Первая аренда",
            minWidth: 150,
            format: (value: string | null) => formatDate(value),
        },
    ]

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
                            👥 Статистика пользователей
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
                {/* Новые пользователи */}
                <div style={{ flex: '1', minWidth: '200px' }}>
                    <KPICard
                        title="Новые пользователи"
                        value={newUsers?.total || 0}
                        trend={newUsers?.growth?.percentage || 0}
                        trendLabel="к прошлому периоду"
                        icon={<PersonAddIcon />}
                        color="#4caf50"
                        loading={loading}
                    />
                </div>

                {/* Активные пользователи */}
                <div style={{ flex: '1', minWidth: '200px' }}>
                    <KPICard
                        title="Активные пользователи"
                        value={activeUsers?.total || 0}
                        subtitle={`мин. ${activeUsers?.minBookings || 2} аренды`}
                        icon={<GroupIcon />}
                        color="#2196f3"
                        loading={loading}
                    />
                </div>

                {/* Конверсия */}
                <div style={{ flex: '1', minWidth: '200px' }}>
                    <KPICard
                        title="Конверсия"
                        value={`${(conversion?.conversionRate || 0).toFixed(1)}%`}
                        subtitle={`${conversion?.convertedUsers || 0} из ${conversion?.totalRegistered || 0}`}
                        icon={<TrendingUpIcon />}
                        color="#ff9800"
                        loading={loading}
                    />
                </div>

                {/* Ср. время до первой аренды */}
                <div style={{ flex: '1', minWidth: '200px' }}>
                    <KPICard
                        title="Ср. время до первой аренды"
                        value={`${(conversion?.averageTimeToFirstBooking || 0).toFixed(0)} дн.`}
                        icon={<StarIcon />}
                        color="#9c27b0"
                        loading={loading}
                    />
                </div>
            </div>

            {/* Charts Row */}
            <div
                style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '24px',
                    marginBottom: '62px'
                }}
            >
                {/* Левая колонка: Динамика регистраций */}
                <div style={{
                    flex: '2',
                    minWidth: '500px',
                    minHeight: '400px'
                }}>
                    <ChartCard
                        title="Динамика регистраций"
                        subtitle="Новые пользователи по дням"
                        loading={loading}
                        height={350}
                    >
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={getDailyStatsData()}>
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis
                                    dataKey="date"
                                    tickFormatter={(v) =>
                                        new Date(v).toLocaleDateString("ru-RU", {
                                            day: "2-digit",
                                            month: "short",
                                        })
                                    }
                                />
                                <YAxis />
                                <Tooltip
                                    labelFormatter={(v) => new Date(v).toLocaleDateString("ru-RU")}
                                    formatter={(value: number, name: string) => {
                                        const label =
                                            name === 'count' ? 'Всего' :
                                                name === 'activated' ? 'Активировано' :
                                                    name === 'administrators' ? 'Администраторы' :
                                                        name === 'regular' ? 'Обычные' : name
                                        return [value, label]
                                    }}
                                />
                                <Legend />
                                <Line
                                    type="monotone"
                                    dataKey="count"
                                    name="Всего регистраций"
                                    stroke="#4caf50"
                                    strokeWidth={3}
                                    dot={{ fill: "#4caf50", strokeWidth: 2, r: 4 }}
                                    activeDot={{ r: 8 }}
                                />
                                <Line
                                    type="monotone"
                                    dataKey="activated"
                                    name="Активированные"
                                    stroke="#2196f3"
                                    strokeWidth={2}
                                    dot={{ fill: "#2196f3", strokeWidth: 2, r: 3 }}
                                />
                            </LineChart>
                        </ResponsiveContainer>
                    </ChartCard>
                </div>

                {/* Правая колонка: Уровни активности */}
                <div style={{
                    flex: '1',
                    minWidth: '300px',
                    minHeight: '400px'
                }}>
                    <ChartCard
                        title="Уровни активности"
                        subtitle="Распределение пользователей"
                        loading={loading}
                        height={350}
                    >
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
                                    label={(entry: any) => `${entry.name}: ${entry.value}`}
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
                </div>
            </div>

            {/* Data Table */}
            <div style={{ marginTop: '16px' }}>
                <DataTable
                    title="Топ пользователей по арендам"
                    columns={tableColumns}
                    rows={topUsers}
                    loading={loading}
                    rowsPerPageOptions={[5, 10, 25]}
                />
            </div>
        </Container>
    )
}

export default UsersStatisticsPage