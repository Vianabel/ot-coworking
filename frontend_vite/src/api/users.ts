import api from './api';
import { LoginData, RegisterData } from '../types/auth';

export const authAPI = {
    register: (data: RegisterData) => api.post('/auth/registration', data),
    login: (data: LoginData) => api.post('/auth/login', data),
    logout: () => api.post('/auth/logout'),
    refresh: () => api.get('/auth/refresh'),
};
