import { JSX, ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { jwtDecode } from 'jwt-decode';

interface ProtectedRouteProps {
    children: ReactNode;
    requiredRole?: 'administrator' | 'user';
}

interface DecodedToken {
    role?: string;
    exp?: number;
}

export const ProtectedRoute = ({ children, requiredRole }: ProtectedRouteProps): JSX.Element | null => {
    const { isAuthenticated, isLoading } = useAuth();
    const token = localStorage.getItem('accessToken');

    if (isLoading) {
        return <div>Loading...</div>;
    }

    if (!token || !isAuthenticated) {
        return <Navigate to="/login" replace />;
    }

    try {
        const decoded = jwtDecode<DecodedToken>(token);
        const userRole = decoded.role?.toLowerCase();

        if (decoded.exp && decoded.exp * 1000 < Date.now()) {
            localStorage.removeItem('accessToken');
            return <Navigate to="/login" replace />;
        }

        if (requiredRole && userRole !== requiredRole) {
            return <Navigate to="/coworkings" replace />;
        }

        return <>{children}</>;
    } catch (error) {
        console.error('Token error:', error);
        localStorage.removeItem('accessToken');
        return <Navigate to="/login" replace />;
    }
};