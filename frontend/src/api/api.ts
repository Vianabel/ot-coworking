import axios from 'axios';

const api = axios.create({
    baseURL: process.env.REACT_APP_API_URL,
});

api.interceptors.request.use((config) => {
    const token = localStorage.getItem('accessToken');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalRequest = error.config;

        // Проверяем наличие response
        if (!error.response) {
            console.error('No response received:', error.message);
            return Promise.reject(new Error('No response from server. Please try again later.'));
        }

        if (error.response.status === 401 && !originalRequest._retry) {
            originalRequest._retry = true;
            const refreshToken = localStorage.getItem('refreshToken');
            if (refreshToken) {
                try {
                    const { data } = await api.post('/refresh-token', { refreshToken });
                    localStorage.setItem('accessToken', data.accessToken);
                    originalRequest.headers.Authorization = `Bearer ${data.accessToken}`;
                    return api(originalRequest);
                } catch (e) {
                    localStorage.removeItem('accessToken');
                    localStorage.removeItem('refreshToken');
                    window.location.href = '/login';
                }
            }
        }
        return Promise.reject(error);
    }
);


export const authAPI = {
    register: (data: RegisterData) => api.post('/users/register', data),
    login: (data: LoginData) => api.post('/users/login', data),
    logout: () => api.post('/users/logout'),
};

export type RegisterData = {
    login: string;
    password: string;
    confirmPassword: string;
};

export type LoginData = {
    login: string;
    password: string;
};