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
        const response = await api.post('/users/submit-password', { password });
        return response.data.isValid;
    } catch (error) {
        console.error('Ошибка проверки пароля', error);
        return false;
    }
};