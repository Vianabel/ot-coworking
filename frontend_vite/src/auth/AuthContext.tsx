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

    // AuthContext.tsx (фрагмент)
    useEffect(() => {
        const checkAuth = async () => {
            setIsLoading(true);
            try {
                const token = localStorage.getItem('accessToken');
                if (token) {
                    try {
                        const payload = jwtDecode<DecodedToken>(token);
                        setIsAuthenticated(true);
                        setRole(payload.role || null);
                        setRoleId(payload.id || null);
                        return;
                    } catch {
                        localStorage.removeItem('accessToken');
                    }
                }

                // Только ОДНА попытка refresh — подавляем ошибку (401) и не прокидываем её дальше
                try {
                    const res = await authAPI.refresh();
                    const newToken = res.data?.accessToken;
                    if (newToken) {
                        localStorage.setItem('accessToken', newToken);
                        const payload = jwtDecode<DecodedToken>(newToken);
                        setIsAuthenticated(true);
                        setRole(payload.role || null);
                        setRoleId(payload.id || null);
                    }
                } catch (refreshErr) {
                    // refresh вернул 401 или другую ошибку — просто считаем пользователя неаутентифицированным
                    console.info('Refresh did not succeed (no active session).', refreshErr);
                }
            } catch (err) {
                console.error('Auth check failed', err);
            } finally {
                setIsLoading(false);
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

    return (
        <AuthContext.Provider
            value={{ isAuthenticated, role, roleId, login, register, logout, isLoading, error }}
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
