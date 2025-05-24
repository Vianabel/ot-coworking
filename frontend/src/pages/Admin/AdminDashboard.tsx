import React from 'react';
import { Container, Typography } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import {useAuth} from "../../auth/AuthContext";

interface PanelItem {
    title: string;
    description: string;
    path: string;
}

const managementPanels: PanelItem[] = [
    {
        title: "Коворкинги",
        description: "Управление коворкингами",
        path: "/admin/coworkings",
    },
    {
        title: "Категории коворкингов",
        description: "Управление категориями коворкингов",
        path: "/admin/categories",
    },
    {
        title: "Категории оборудования",
        description: "Управление категориями оборудования",
        path: "/admin/facility-categories",
    },
    {
        title: "Типы оборудования",
        description: "Управление типами оборудования",
        path: "/admin/facility-types",
    },
    {
        title: "Адреса коворкингов",
        description: "Управление адресами",
        path: "/admin/locations",
    },
    {
        title: "Выйти",
        description: "Выйти с аккаунта",
        path: "/",
    },
];

const AdminDashboard: React.FC = () => {
    const navigate = useNavigate();
    const { logout } = useAuth();
    const handleClick = (path: string) => {
        navigate(path);
    };

    return (
        <Container style={{ marginTop: '32px' }}>
            <Typography variant="h4" align="center" gutterBottom>
                Панель Администратора
            </Typography>
            <div
                style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '16px',
                    justifyContent: 'flex-start',
                }}
            >
                {managementPanels.map(panel => {
                    const isLogout = panel.title === 'Выйти';
                    const panelStyle = {
                        flex: '0 0 calc(33.33% - 16px)',
                        cursor: 'pointer',
                        backgroundColor: isLogout ? '#ec6f6f' : '#ffffff',
                        border: '1px solid #ccc',
                        borderRadius: '4px',
                        boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)',
                        padding: '16px',
                        boxSizing: 'border-box' as const,
                    };

                    return (
                        <div
                            key={panel.path}
                            onClick={() => {
                                if (isLogout) {
                                    logout();
                                    handleClick(panel.path);
                                } else {
                                    handleClick(panel.path)
                                }
                            }}
                            style={panelStyle}
                        >
                            <div
                                style={{
                                    fontSize: '1.25rem',
                                    fontWeight: 'bold',
                                    marginBottom: '8px',
                                }}
                            >
                                {panel.title}
                            </div>
                            <div
                                style={{
                                    fontSize: '0.875rem',
                                    color: '#666666',
                                }}
                            >
                                {panel.description}
                            </div>
                        </div>
                    );
                })}
            </div>
        </Container>
    );
};

export default AdminDashboard;
