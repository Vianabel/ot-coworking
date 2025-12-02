import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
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
            const urlParams = new URLSearchParams(window.location.search);
            const accessToken = urlParams.get('accessToken');

            if (accessToken) {
                localStorage.setItem('accessToken', accessToken);

                const payload = jwtDecode<DecodedToken>(accessToken);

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