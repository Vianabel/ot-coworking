import api from './api';
import {
    Picture,
    CreatePictureDto,
    UpdatePictureDto,
    DeletePictureDto,
} from '../types/picture';
import axios from 'axios';

export const fetchPicturesByCoworkingId = async (
    coworkingId: number
): Promise<Picture[]> => {
    const response = await api.get(`/pictures/${coworkingId}`);
    return response.data;
};

export const addPicture = async (file: File, coworkingId: number) => {
    const formData = new FormData();
    formData.append('image', file);
    formData.append("coworkingId", String(coworkingId));

    return api.post('/pictures', formData, {
        headers: {
            'Content-Type': 'multipart/form-data',
        },
    });
};

export const fetchPictureById = async (id: number): Promise<Picture> => {
    const response = await api.get(`/pictures/by-id/${id}`);
    return response.data;
};

export const updatePicture = async (
    id: number,
    file: File,
    coworkingId: number
): Promise<Picture> => {
    const formData = new FormData();
    formData.append('image', file);
    formData.append('coworkingId', String(coworkingId));

    const response = await api.put(`/pictures/${id}`, formData, {
        headers: {
            'Content-Type': 'multipart/form-data',
        },
    });
    return response.data;
};

export const deletePicture = async (
    id: number,
    dto?: DeletePictureDto
): Promise<{ message: string }> => {
    const response = await api.delete(`/pictures/${id}`, { data: dto });
    return response.data;
};
