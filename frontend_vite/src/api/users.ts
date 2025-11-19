import api from './api';
import { LoginData, RegisterData } from '../types/auth';

export const authAPI = {
    register: (data: RegisterData) => api.post('/users/registration', data),
    login: (data: LoginData) => api.post('/users/login', data),
    logout: () => api.post('/users/logout'),
    refresh: () => api.get('/users/refresh'),
};
