import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import {jwtDecode} from "jwt-decode";

interface DecodedToken {
    id?: string;
    role?: string;
    iat?: number;
    exp?: number;
}

export const GoogleSuccessHandler = () => {
    const navigate = useNavigate();

    useEffect(() => {
        const handleGoogleSuccess = () => {
            // Получаем accessToken из URL parameters
            const urlParams = new URLSearchParams(window.location.search);
            const accessToken = urlParams.get('accessToken');

            if (accessToken) {
                localStorage.setItem('accessToken', accessToken);

                // Декодируем токен чтобы получить данные пользователя
                const payload = jwtDecode<DecodedToken>(accessToken);

                // Обновляем состояние аутентификации
                // Здесь вам нужно добавить способ обновить состояние в AuthContext
                // Например, через callback или обновление контекста

                // Перенаправляем на нужную страницу
                if (payload.role === 'administrator') {
                    navigate('/admin/dashboard');
                } else {
                    navigate('/coworkings');
                }
            } else {
                navigate('/login?error=google_auth_failed');
            }
        };

        handleGoogleSuccess();
    }, [navigate]);

    return <div>Processing Google login...</div>;
};