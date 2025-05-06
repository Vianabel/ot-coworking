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
        title: "Coworkings",
        description: "Manage coworkings",
        path: "/admin/coworkings",
    },
    {
        title: "Categories",
        description: "Manage categories",
        path: "/admin/categories",
    },
    {
        title: "Facility Categories",
        description: "Manage facility categories",
        path: "/admin/facility-categories",
    },
    {
        title: "Facility Types",
        description: "Manage facility types",
        path: "/admin/facility-types",
    },
    {
        title: "Locations",
        description: "Manage locations",
        path: "/admin/locations",
    },
    {
        title: "Logout",
        description: "Logout from account",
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
                Admin Dashboard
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
                    const isLogout = panel.title === 'Logout';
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
