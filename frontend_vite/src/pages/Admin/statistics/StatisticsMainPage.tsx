"use client"

import { Link } from "react-router-dom";
import type React from "react"
import {Container, Typography, Box, Button} from "@mui/material"
import TrendingUpIcon from "@mui/icons-material/TrendingUp"
import PeopleIcon from "@mui/icons-material/People"
import BusinessIcon from "@mui/icons-material/Business"
import StarIcon from "@mui/icons-material/Star"
import EventIcon from "@mui/icons-material/Event"
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import {CloudDownloadIcon} from "lucide-react";

interface StatPanel {
    title: string
    description: string
    path: string
    icon: React.ReactNode
    color: string
}

const statisticsPanels: StatPanel[] = [
    {
        title: "Финансовая статистика",
        description: "Выручка, средний чек, прибыльные дни, динамика",
        path: "/admin/statistics/finance",
        icon: <TrendingUpIcon sx={{ fontSize: 48 }} />,
        color: "#4caf50",
    },
    {
        title: "Статистика аренд",
        description: "Загрузка, пиковые часы, сезонность, статусы",
        path: "/admin/statistics/bookings",
        icon: <EventIcon sx={{ fontSize: 48 }} />,
        color: "#2196f3",
    },
    {
        title: "Статистика пользователей",
        description: "Новые пользователи, активность, конверсия",
        path: "/admin/statistics/users",
        icon: <PeopleIcon sx={{ fontSize: 48 }} />,
        color: "#9c27b0",
    },
    {
        title: "Статистика коворкингов",
        description: "Рейтинги, сравнение, загрузка по времени",
        path: "/admin/statistics/coworkings",
        icon: <BusinessIcon sx={{ fontSize: 48 }} />,
        color: "#ff9800",
    },
    {
        title: "Статистика отзывов",
        description: "Распределение оценок, тренды, анализ текста",
        path: "/admin/statistics/feedback",
        icon: <StarIcon sx={{ fontSize: 48 }} />,
        color: "#f44336",
    },
    {
        title: "Экспорт сырых данных",
        description: "Выгрузка аренд и платежей в CSV",
        path: "/admin/statistics/raw-data-export",
        icon: <CloudDownloadIcon style={{ fontSize: 48 }} />,
        color: "#673ab7",
    },
]

const StatisticsMainPage: React.FC = () => {
    return (
        <Container sx={{ mt: 4, mb: 4 }}>
            <Link to="/admin/dashboard" style={{ textDecoration: "none" }}>
                <Button
                    startIcon={<ArrowBackIcon />}
                    variant="outlined"
                    sx={{ mb: 2 }}
                >
                    Назад в панель управления
                </Button>
            </Link>
            <Box sx={{ mb: 4 }}>
                <Typography variant="h4" fontWeight={700} align="center">
                    📊 Центр статистики
                </Typography>
                <Typography variant="body1" color="text.secondary" align="center" sx={{ mt: 1 }}>
                    Выберите раздел для просмотра детальной аналитики
                </Typography>
            </Box>

            <div
                style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '24px',
                    justifyContent: 'center',
                    alignItems: 'flex-start',
                }}
            >
                {statisticsPanels.map((panel) => (
                    <div
                        key={panel.path}
                        style={{
                            flex: '0 0 calc(33.333% - 16px)',
                            minWidth: '300px',
                            maxWidth: '400px',
                            height: '220px',
                            marginBottom: '44px',
                        }}
                    >
                        <Link to={panel.path} style={{ textDecoration: "none", display: 'block', height: '100%' }}>
                            <div
                                style={{
                                    padding: '24px',
                                    cursor: 'pointer',
                                    borderRadius: '12px',
                                    height: '100%',
                                    transition: 'all 0.3s ease',
                                    borderTop: `4px solid ${panel.color}`,
                                    display: 'flex',
                                    flexDirection: 'column',
                                    backgroundColor: '#ffffff',
                                    boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                                    border: '1px solid #e0e0e0',
                                }}
                                onMouseEnter={(e) => {
                                    e.currentTarget.style.transform = 'translateY(-8px)';
                                    e.currentTarget.style.boxShadow = '0 8px 25px rgba(0,0,0,0.15)';
                                }}
                                onMouseLeave={(e) => {
                                    e.currentTarget.style.transform = 'translateY(0)';
                                    e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.1)';
                                }}
                            >
                                <div
                                    style={{
                                        display: "flex",
                                        flexDirection: "column",
                                        alignItems: "center",
                                        textAlign: "center",
                                        height: '100%',
                                        justifyContent: 'center',
                                    }}
                                >
                                    <div
                                        style={{
                                            backgroundColor: `${panel.color}15`,
                                            borderRadius: "50%",
                                            padding: '16px',
                                            marginBottom: '16px',
                                            color: panel.color,
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                        }}
                                    >
                                        {panel.icon}
                                    </div>
                                    <Typography
                                        variant="h6"
                                        fontWeight={600}
                                        gutterBottom
                                        sx={{
                                            fontSize: '1.125rem',
                                            marginBottom: '12px'
                                        }}
                                    >
                                        {panel.title}
                                    </Typography>
                                    <Typography
                                        variant="body2"
                                        sx={{
                                            color: '#6c757d',
                                            lineHeight: 1.5
                                        }}
                                    >
                                        {panel.description}
                                    </Typography>
                                </div>
                            </div>
                        </Link>
                    </div>
                ))}
            </div>
        </Container>
    )
}

export default StatisticsMainPage