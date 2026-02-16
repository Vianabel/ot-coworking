import api from './api';
import { Picture } from '../types/picture';

export const fetchPictureById = async (id: number): Promise<Picture> => {
    const response = await api.get(`/pictures/${id}`);
    return response.data;
};

export const addPicture = async (file: File, coworkingId: number): Promise<Picture> => {
    const formData = new FormData();
    formData.append('image', file);
    formData.append('coworkingId', coworkingId.toString());

    const response = await api.post('/pictures', formData, {
        headers: {
            'Content-Type': 'multipart/form-data',
        },
    });
    return response.data;
};

export const addPictures = async (files: File[], coworkingId: number): Promise<Picture[]> => {
    const formData = new FormData();
    files.forEach(file => formData.append('images', file));
    formData.append('coworkingId', coworkingId.toString());

    const response = await api.post('/pictures/bulk', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
};

export const updatePicture = async (
    id: number,
    file: File,
    coworkingId: number
): Promise<Picture> => {
    const formData = new FormData();
    formData.append('image', file);
    formData.append('coworkingId', coworkingId.toString());

    const response = await api.put(`/pictures/${id}`, formData, {
        headers: {
            'Content-Type': 'multipart/form-data',
        },
    });
    return response.data;
};

export const deletePicture = async (
    id: number
): Promise<{ message: string }> => {
    const response = await api.delete(`/pictures/${id}`);
    return response.data;
};