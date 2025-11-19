import axios from 'axios';

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3408',
    withCredentials: true, // важно: чтобы браузер отправлял httpOnly куки на бек
});

api.interceptors.request.use((config) => {
    const token = localStorage.getItem('accessToken');
    if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

let isRefreshing = false;
let failedQueue: Array<{
    resolve: (value?: any) => void;
    reject: (err: any) => void;
}> = [];

const processQueue = (error: any, token: string | null = null) => {
    failedQueue.forEach((p) => {
        if (error) p.reject(error);
        else p.resolve(token);
    });
    failedQueue = [];
};

api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalRequest = error.config;
        console.log('🔄 Interceptor triggered:', {
            url: originalRequest?.url,
            status: error.response?.status,
            _retry: originalRequest?._retry
        });

        if (!originalRequest ||
            originalRequest.url?.includes('/refresh') ||
            originalRequest.url?.includes('/users/login') ||
            originalRequest.method === 'options' ||
            originalRequest._retry) {
            console.log('🚫 Interceptor skipped - excluded route or already retried');
            return Promise.reject(error);
        }

        if (error.response?.status === 401 && !originalRequest._retry) {
            console.log('🔐 401 detected, attempting refresh...');
            originalRequest._retry = true;

            if (isRefreshing) {
                console.log('⏳ Refresh in progress, queuing request...');
                return new Promise((resolve, reject) => {
                    failedQueue.push({ resolve, reject });
                })
                    .then((token) => {
                        console.log('✅ Queued request resolved with new token');
                        originalRequest.headers.Authorization = `Bearer ${token}`;
                        return api(originalRequest);
                    })
                    .catch((err) => {
                        console.error('❌ Queued request failed:', err);
                        return Promise.reject(err);
                    });
            }

            isRefreshing = true;
            console.log('🔄 Starting token refresh...');

            try {
                const refreshResponse = await api.get('/refresh');
                const newAccessToken = refreshResponse.data.accessToken;
                console.log('✅ Refresh successful, new token:', newAccessToken ? 'received' : 'missing');

                if (newAccessToken) {
                    localStorage.setItem('accessToken', newAccessToken);
                    api.defaults.headers.common.Authorization = `Bearer ${newAccessToken}`;
                    processQueue(null, newAccessToken);

                    originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
                    console.log('🔄 Retrying original request with new token');
                    return api(originalRequest);
                } else {
                    throw new Error('No access token in refresh response');
                }
            } catch (err) {
                console.error('❌ Refresh failed:', err);
                processQueue(err, null);
                localStorage.removeItem('accessToken');

                // ВМЕСТО ПЕРЕНАПРАВЛЕНИЯ НА /login - сбрасываем состояние и остаемся на текущей странице
                console.log('🔐 Authentication failed, resetting auth state');

                // Создаем кастомное событие для уведомления AuthContext о необходимости сброса
                window.dispatchEvent(new CustomEvent('authRefreshFailed'));

                return Promise.reject(err);
            } finally {
                isRefreshing = false;
                console.log('🏁 Refresh process completed');
            }
        }

        console.log('📨 Passing through non-401 error');
        return Promise.reject(error);
    }
);

export default api;
