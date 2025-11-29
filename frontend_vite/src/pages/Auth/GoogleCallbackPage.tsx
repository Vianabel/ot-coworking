import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { jwtDecode } from 'jwt-decode';

interface DecodedToken {
    role?: string;
    roleId?: string;
    iat?: number;
    exp?: number;
}

export const GoogleCallbackPage = () => {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    useEffect(() => {
        const handleGoogleCallback = async () => {
            try {
                const accessToken = searchParams.get('accessToken');

                if (!accessToken) {
                    console.error('No access token in URL');
                    navigate('/login?error=google_auth_failed');
                    return;
                }

                // Сохраняем токен в localStorage
                localStorage.setItem('accessToken', accessToken);

                // Декодируем токен для получения роли
                const decoded = jwtDecode<DecodedToken>(accessToken);
                const userRole = decoded.role?.toLowerCase();

                // Редирект по роли
                if (userRole === 'administrator') {
                    navigate('/admin/dashboard');
                } else {
                    navigate('/coworkings');
                }

            } catch (error) {
                console.error('Google callback error:', error);
                navigate('/login?error=google_auth_failed');
            }
        };

        handleGoogleCallback();
    }, [navigate, searchParams]);

    return <div>Processing Google login...</div>;
};