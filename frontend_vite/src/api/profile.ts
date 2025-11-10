import api from './api';

export interface EditProfileData {
    name?: string;
    email?: string;
}

export const getProfile = async () => {
    const response = await api.get('/profiles');
    return response.data;
};

export const editProfile = async (data: EditProfileData) => {
    const response = await api.patch('/profiles/edit', data);
    return response.data;
};