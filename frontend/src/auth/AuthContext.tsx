import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { authAPI } from '../api/users';
import {LoginData, RegisterData} from "../types/auth";

interface AuthContextType {
    isAuthenticated: boolean;
    role: 'client' | 'admin' | null;
    roleId: string | null;
    login: (data: LoginData) => Promise<void>;
    register: (data: RegisterData) => Promise<void>;
    logout: () => Promise<void>;
    isLoading: boolean;
    error: string | null;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface ApiError {
    response?: {
        data?: {
            message?: string;
        };
    };
    message?: string;
}

export const AuthProvider = ({ children }: { children: ReactNode }) => {
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [role, setRole] = useState<'client' | 'admin' | null>(null);
    const [roleId, setRoleId] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const checkAuth = async () => {
            const token = localStorage.getItem('accessToken');
            if (token) {
                try {
                    const payload = JSON.parse(atob(token.split('.')[1]))
                    console.log(token)
                    console.log(payload)

                    setIsAuthenticated(true);
                    setRole(payload.role);
                    setRoleId(payload.roleId);
                } catch (e) {
                    localStorage.removeItem('accessToken');
                    localStorage.removeItem('refreshToken');
                }
            }
            setIsLoading(false);
        };

        checkAuth().catch(error => {
            console.error('Auth check error:', error);
        });
    }, []);

    const login = async (data: LoginData) => {
        try {
            setError(null);
            console.log('Attempting login with:', data); // Логирование
            const response = await authAPI.login(data);
            console.log('Login response:', response.data); // Логирование

            localStorage.setItem('accessToken', response.data.accessToken);
            localStorage.setItem('refreshToken', response.data.refreshToken);

            const payload = JSON.parse(atob(response.data.accessToken.split('.')[1]));
            setIsAuthenticated(true);
            setRole(payload.role);
            setRoleId(payload.roleId);

            return response.data;
        } catch (err) {
            console.error('Login error details:', {
                error: err,
                isAxiosError: (err as any).isAxiosError,
                response: (err as any).response,
            });

            let errorMessage = 'Login failed';
            const axiosError = err as any;

            if (axiosError.response) {
                errorMessage = axiosError.response.data?.message ||
                    axiosError.response.statusText ||
                    `Server error: ${axiosError.response.status}`;
            } else if (axiosError.request) {
                errorMessage = 'No response from server - is backend running?';
            } else {
                errorMessage = axiosError.message || 'Login error';
            }

            setError(errorMessage);
            throw new Error(errorMessage);
        }
    };

    const register = async (data: RegisterData) => {
        try {
            setError(null);
            await authAPI.register(data);
            // После успешной регистрации автоматически логиним пользователя
            await login({ login: data.login, password: data.password });
        } catch (err) {
            const error = err as ApiError;
            setError(error.response?.data?.message || error.message || 'Registration failed');
            throw err;
        }
    };

    const logout = async () => {
        try {
            await authAPI.logout();
        } catch (err) {
            console.error('Logout error:', err);
        } finally {
            localStorage.removeItem('accessToken');
            localStorage.removeItem('refreshToken');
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
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};