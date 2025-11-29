import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { authAPI } from '../api/users';
import { LoginData, RegisterData } from '../types/auth';
import {jwtDecode} from 'jwt-decode';

interface DecodedToken {
    id?: string;
    role?: string;
    iat?: number;
    exp?: number;
}

interface AuthContextType {
    isAuthenticated: boolean;
    role: string | null;
    roleId: string | null;
    login: (data: LoginData) => Promise<void>;
    register: (data: RegisterData) => Promise<void>;
    logout: () => Promise<void>;
    googleLogin: () => void;
    isLoading: boolean;
    error: string | null;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [role, setRole] = useState<string | null>(null);
    const [roleId, setRoleId] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const handleAuthRefreshFailed = () => {
            console.log('🔐 Auth refresh failed event received');
            localStorage.removeItem('accessToken');
            setIsAuthenticated(false);
            setRole(null);
            setRoleId(null);
        };

        window.addEventListener('authRefreshFailed', handleAuthRefreshFailed);

        return () => {
            window.removeEventListener('authRefreshFailed', handleAuthRefreshFailed);
        };
    }, []);

    // ОТДЕЛЬНЫЙ useEffect для обработки Google callback
    useEffect(() => {
        // Проверяем, есть ли токен в URL после Google auth редиректа
        const urlParams = new URLSearchParams(window.location.search);
        const accessTokenFromUrl = urlParams.get('accessToken');

        if (accessTokenFromUrl) {
            console.log('🔐 Found access token in URL, saving...');
            localStorage.setItem('accessToken', accessTokenFromUrl);

            // Убираем токен из URL
            window.history.replaceState({}, '', window.location.pathname);

            // Обновляем состояние аутентификации
            const payload = jwtDecode<DecodedToken>(accessTokenFromUrl);
            setIsAuthenticated(true);
            setRole(payload.role || null);
            setRoleId(payload.id || null);
        }
    }, []);

    // ОТДЕЛЬНЫЙ useEffect для проверки аутентификации
    useEffect(() => {
        const checkAuth = async () => {
            setIsLoading(true);
            try {
                const token = localStorage.getItem('accessToken');
                console.log('🔍 Initial auth check - token:', token);

                if (token) {
                    try {
                        const payload = jwtDecode<DecodedToken>(token);
                        const currentTime = Date.now() / 1000;

                        if (payload.exp && payload.exp < currentTime) {
                            console.log('⏰ Token expired, attempting refresh...');
                            await attemptRefresh();
                        } else {
                            console.log('✅ Token valid');
                            setIsAuthenticated(true);
                            setRole(payload.role || null);
                            setRoleId(payload.id || null);
                        }
                    } catch (decodeError) {
                        console.error('❌ Token decode error, attempting refresh...');
                        await attemptRefresh();
                    }
                } else {
                    console.log('❌ No token, attempting refresh...');
                    await attemptRefresh();
                }
            } catch (err) {
                console.error('Auth check failed', err);
            } finally {
                setIsLoading(false);
            }
        };

        const attemptRefresh = async () => {
            try {
                console.log('🔄 Attempting token refresh...');
                const response = await authAPI.refresh();
                const newAccessToken = response.data.accessToken;

                if (newAccessToken) {
                    console.log('✅ Refresh successful');
                    localStorage.setItem('accessToken', newAccessToken);
                    const payload = jwtDecode<DecodedToken>(newAccessToken);
                    setIsAuthenticated(true);
                    setRole(payload.role || null);
                    setRoleId(payload.id || null);
                }
            } catch (error) {
                console.log('❌ Refresh failed - user not authenticated');
                setIsAuthenticated(false);
                setRole(null);
                setRoleId(null);
            }
        };

        checkAuth();
    }, []);

    const login = async (data: LoginData) => {
        try {
            setError(null);
            const response = await authAPI.login(data);
            const accessToken = response.data.accessToken;
            if (!accessToken) throw new Error('Access token not provided');
            localStorage.setItem('accessToken', accessToken);
            const payload = jwtDecode<DecodedToken>(accessToken);
            setIsAuthenticated(true);
            setRole(payload.role || null);
            setRoleId(payload.id || null);
        } catch (err: any) {
            let message = 'Login failed';
            if (err?.response?.data?.message) message = err.response.data.message;
            else if (err?.message) message = err.message;
            setError(message);
            throw err;
        }
    };

    const register = async (data: RegisterData) => {
        try {
            setError(null);
            await authAPI.register(data);
            await login({ email: data.email, password: data.password });
        } catch (err: any) {
            setError(err?.response?.data?.message || err?.message || 'Registration error');
            throw err;
        }
    };

    const logout = async () => {
        try {
            await authAPI.logout();
        } catch (err) {
            console.error('Logout error', err);
        } finally {
            localStorage.removeItem('accessToken');
            setIsAuthenticated(false);
            setRole(null);
            setRoleId(null);
        }
    };

    const googleLogin = () => {
        window.location.href = `${import.meta.env.VITE_API_URL}/auth/google`;
    };

    return (
        <AuthContext.Provider
            value={{ isAuthenticated, role, roleId, login, register, logout, googleLogin, isLoading, error }}
        >
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) throw new Error('AuthProvider missing');
    return context;
};