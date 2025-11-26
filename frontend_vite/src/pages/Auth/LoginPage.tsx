import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {Button, TextField} from '@mui/material';
import { useAuth } from '../../auth/AuthContext';
import AuthForm from '../../components/AuthForm';
import {jwtDecode} from 'jwt-decode';
import GoogleIcon from '@mui/icons-material/Google';

interface DecodedToken {
    role?: string;
    roleId?: string;
    iat?: number;
    exp?: number;
}

export const LoginPage = () => {
    const [loginData, setLoginData] = useState({ email: '', password: '' });
    const { login, error, isLoading } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const { googleLogin } = useAuth();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);
        try {
            await login(loginData);
            const token = localStorage.getItem('accessToken');
            if (!token) throw new Error('No access token found');
            const decoded = jwtDecode<DecodedToken>(token);
            const userRole = decoded.role?.toLowerCase();

            // Проверяем, был ли пользователь перенаправлен с защищенной страницы
            const from = location.state?.from?.pathname;

            if (from) {
                // Если был перенаправлен - возвращаем на ту же страницу
                console.log('✅ Login successful, redirecting back to:', from);
                navigate(from, { replace: true });
            } else {
                // Если зашел напрямую на логин - редиректим по роли
                console.log('✅ Login successful, redirecting by role:', userRole);
                if (userRole === 'administrator') {
                    navigate('/admin/dashboard');
                } else {
                    navigate('/coworkings');
                }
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
            isLoading={isLoading || isSubmitting}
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

            <Button
                fullWidth
                variant="outlined"
                startIcon={<GoogleIcon />}
                onClick={googleLogin}
                style={{ marginTop: '16px' }}
            >
                Войти через Google
            </Button>
        </AuthForm>
    );
};