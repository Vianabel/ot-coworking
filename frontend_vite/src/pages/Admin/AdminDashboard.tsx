import React from 'react';
import { Container, Typography, Box } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { useAuth } from "../../auth/AuthContext";
import BusinessIcon from '@mui/icons-material/Business';
import CategoryIcon from '@mui/icons-material/Category';
import BuildIcon from '@mui/icons-material/Build';
import SettingsIcon from '@mui/icons-material/Settings';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import AnalyticsIcon from '@mui/icons-material/Analytics';
import ExitToAppIcon from '@mui/icons-material/ExitToApp';

interface PanelItem {
    title: string;
    description: string;
    path: string;
    icon: React.ReactNode;
    color: string;
}

const managementPanels: PanelItem[] = [
    {
        title: "Коворкинги",
        description: "Управление коворкингами",
        path: "/admin/coworkings",
        icon: <BusinessIcon sx={{ fontSize: 48 }} />,
        color: "#2196f3",
    },
    {
        title: "Категории коворкингов",
        description: "Управление категориями коворкингов",
        path: "/admin/categories",
        icon: <CategoryIcon sx={{ fontSize: 48 }} />,
        color: "#4caf50",
    },
    {
        title: "Категории оборудования",
        description: "Управление категориями оборудования",
        path: "/admin/facility-categories",
        icon: <BuildIcon sx={{ fontSize: 48 }} />,
        color: "#ff9800",
    },
    {
        title: "Типы оборудования",
        description: "Управление типами оборудования",
        path: "/admin/facility-types",
        icon: <SettingsIcon sx={{ fontSize: 48 }} />,
        color: "#9c27b0",
    },
    {
        title: "Адреса коворкингов",
        description: "Управление адресами",
        path: "/admin/locations",
        icon: <LocationOnIcon sx={{ fontSize: 48 }} />,
        color: "#f44336",
    },
    {
        title: "Статистика",
        description: "Просмотр статистики",
        path: "/admin/statistics",
        icon: <AnalyticsIcon sx={{ fontSize: 48 }} />,
        color: "#00bcd4",
    },
    {
        title: "Выйти",
        description: "Выйти с аккаунта",
        path: "/",
        icon: <ExitToAppIcon sx={{ fontSize: 48 }} />,
        color: "#757575",
    },
];

const AdminDashboard: React.FC = () => {
    const navigate = useNavigate();
    const { logout } = useAuth();

    const handleClick = (path: string, isLogout: boolean = false) => {
        if (isLogout) {
            logout();
        }
        navigate(path);
    };

    return (
        <Container sx={{ mt: 4, mb: 4 }}>
            <Box sx={{ mb: 4 }}>
                <Typography variant="h4" fontWeight={700} align="center">
                    🛠️ Панель Администратора
                </Typography>
                <Typography variant="body1" color="text.secondary" align="center" sx={{ mt: 1 }}>
                    Управление коворкингами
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
                {managementPanels.map((panel) => {
                    const isLogout = panel.title === 'Выйти';

                    return (
                        <div
                            key={panel.path}
                            style={{
                                flex: '0 0 calc(33.333% - 16px)',
                                minWidth: '200px',
                                maxWidth: '300px',
                                height: '180px',
                                marginBottom: '44px',
                            }}
                        >
                            <div
                                onClick={() => handleClick(panel.path, isLogout)}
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
                                            marginBottom: '36px',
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
                                            marginBottom: '28px'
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
                        </div>
                    );
                })}
            </div>
        </Container>
    );
};

export default AdminDashboard;