import api from './api';

export interface EditProfileData {
    name?: string;
    email?: string;
}

export const getProfile = async () => {
    const response = await api.get('/profiles/me');
    return response.data;
};

export const editProfile = async (data: EditProfileData) => {
    const response = await api.patch('/profiles/me', data);
    return response.data;
};

export const submitPassword = async (password: string): Promise<boolean> => {
    try {
        const response = await api.post('/auth/submit-password', { password });
        return response.data.isValid;
    } catch (error) {
        return false;
    }
};

export const forgotPassword = async (email: string) => {
    const response = await api.post('/auth/forgot-password', { email });
    return response.data;
};

export const resetPassword = async (token: string, password: string) => {
    const response = await api.post('/auth/reset-password', { token, password });
    return response.data;
};