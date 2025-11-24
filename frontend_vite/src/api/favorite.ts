import api from './api';
import {
    Favorite,
    CreateFavoriteDto,
} from '../types/favorite';

export const fetchUserFavoritesPaginated = async (page = 1, limit = 10, search = '') => {
    const response = await api.get('/favorites', {
        params: { page, limit, search }
    });
    return response.data;
};

export const checkIsFavorite = async (coworkingId: number): Promise<{ isFavorite: boolean }> => {
    const response = await api.get(`/favorites/check/${coworkingId}`);
    return response.data;
};

export const getFavoriteCount = async (coworkingId: number): Promise<{ count: number }> => {
    const response = await api.get(`/favorites/count/${coworkingId}`);
    return response.data;
};

export const addFavorite = async (dto: CreateFavoriteDto): Promise<Favorite> => {
    const response = await api.post('/favorites', dto);
    return response.data;
};

export const removeFavoriteById = async (coworkingId: number): Promise<{ message: string }> => {
    const response = await api.delete(`/favorites/${coworkingId}`);
    return response.data;
};