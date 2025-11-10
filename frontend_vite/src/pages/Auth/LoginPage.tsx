import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { TextField } from '@mui/material';
import { useAuth } from '../../auth/AuthContext';
import AuthForm from '../../components/AuthForm';
import {jwtDecode} from 'jwt-decode';

interface DecodedToken {
    role?: string;
    roleId?: string;
    iat?: number;
    exp?: number;
}

export const LoginPage = () => {
    const [loginData, setLoginData] = useState({ email: '', password: '' });
    const { login, error, isLoading, role } = useAuth();
    const navigate = useNavigate();
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);
        try {
            await login(loginData);
            const token = localStorage.getItem('accessToken');
            if (!token) throw new Error('No access token found');
            const decoded = jwtDecode<DecodedToken>(token);
            const userRole = decoded.role?.toLowerCase();
            if (userRole === 'administrator') {
                navigate('/admin/dashboard');
            } else {
                navigate('/coworkings');
            }
        } catch (err) {
            console.error('Login error:', err);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <AuthForm
            title="Логин"
            onSubmit={handleSubmit}
            submitButtonLabel="Войти в аккаунт"
            isLoading={isLoading}
            error={error}
            footerText="Нет аккаунта? "
            footerLink="/register"
            footerLinkText="Зарегистрироваться"
        >
            <TextField
                label="Логин"
                variant="outlined"
                fullWidth
                margin="normal"
                value={loginData.email}
                onChange={(e) =>
                    setLoginData({ ...loginData, email: e.target.value })
                }
                required
            />
            <TextField
                label="Пароль"
                type="password"
                variant="outlined"
                fullWidth
                margin="normal"
                value={loginData.password}
                onChange={(e) =>
                    setLoginData({ ...loginData, password: e.target.value })
                }
                required
            />
        </AuthForm>
    );
};
