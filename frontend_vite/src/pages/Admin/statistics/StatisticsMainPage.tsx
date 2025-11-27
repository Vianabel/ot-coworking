"use client"

import type React from "react"
import { Container, Typography, Box, Paper, Grid } from "@mui/material"
import Link from "next/link"
import TrendingUpIcon from "@mui/icons-material/TrendingUp"
import PeopleIcon from "@mui/icons-material/People"
import BusinessIcon from "@mui/icons-material/Business"
import StarIcon from "@mui/icons-material/Star"
import EventIcon from "@mui/icons-material/Event"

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
        path: "/statistics/finance",
        icon: <TrendingUpIcon sx={{ fontSize: 48 }} />,
        color: "#4caf50",
    },
    {
        title: "Статистика бронирований",
        description: "Загрузка, пиковые часы, сезонность, статусы",
        path: "/statistics/bookings",
        icon: <EventIcon sx={{ fontSize: 48 }} />,
        color: "#2196f3",
    },
    {
        title: "Статистика пользователей",
        description: "Новые пользователи, активность, конверсия",
        path: "/statistics/users",
        icon: <PeopleIcon sx={{ fontSize: 48 }} />,
        color: "#9c27b0",
    },
    {
        title: "Статистика коворкингов",
        description: "Рейтинги, сравнение, загрузка по времени",
        path: "/statistics/coworkings",
        icon: <BusinessIcon sx={{ fontSize: 48 }} />,
        color: "#ff9800",
    },
    {
        title: "Статистика отзывов",
        description: "Распределение оценок, тренды, анализ текста",
        path: "/statistics/feedback",
        icon: <StarIcon sx={{ fontSize: 48 }} />,
        color: "#f44336",
    },
]

const StatisticsMainPage: React.FC = () => {
    return (
        <Container sx={{ mt: 4, mb: 4 }}>
            <Box sx={{ mb: 4 }}>
                <Typography variant="h4" fontWeight={700} align="center">
                    📊 Центр статистики
                </Typography>
                <Typography variant="body1" color="text.secondary" align="center" sx={{ mt: 1 }}>
                    Выберите раздел для просмотра детальной аналитики
                </Typography>
            </Box>

            <Grid container spacing={3}>
                {statisticsPanels.map((panel) => (
                    <Grid item xs={12} sm={6} md={4} key={panel.path}>
                        <Link href={panel.path} style={{ textDecoration: "none" }}>
                            <Paper
                                elevation={3}
                                sx={{
                                    p: 3,
                                    cursor: "pointer",
                                    borderRadius: 3,
                                    height: "100%",
                                    transition: "all 0.3s ease",
                                    borderTop: `4px solid ${panel.color}`,
                                    "&:hover": {
                                        transform: "translateY(-8px)",
                                        boxShadow: 6,
                                    },
                                }}
                            >
                                <Box
                                    sx={{
                                        display: "flex",
                                        flexDirection: "column",
                                        alignItems: "center",
                                        textAlign: "center",
                                    }}
                                >
                                    <Box
                                        sx={{
                                            bgcolor: `${panel.color}15`,
                                            borderRadius: "50%",
                                            p: 2,
                                            mb: 2,
                                            color: panel.color,
                                        }}
                                    >
                                        {panel.icon}
                                    </Box>
                                    <Typography variant="h6" fontWeight={600} gutterBottom>
                                        {panel.title}
                                    </Typography>
                                    <Typography variant="body2" color="text.secondary">
                                        {panel.description}
                                    </Typography>
                                </Box>
                            </Paper>
                        </Link>
                    </Grid>
                ))}
            </Grid>
        </Container>
    )
}

export default StatisticsMainPage
