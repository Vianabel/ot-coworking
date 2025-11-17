import api from './api';
import {
    Favorite,
    CreateFavoriteDto,
    DeleteFavoriteDto
} from '../types/favorite';

export const fetchUserFavorites = async (): Promise<Favorite[]> => {
    const response = await api.get('/favorites');
    return response.data;
};

export const fetchUserFavoriteIds = async (): Promise<number[]> => {
    const response = await api.get('/favorites/ids');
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

export const removeFavorite = async (dto: DeleteFavoriteDto): Promise<{ message: string }> => {
    const response = await api.delete('/favorites', { data: dto });
    return response.data;
};

export const removeFavoriteById = async (coworkingId: number): Promise<{ message: string }> => {
    const response = await api.delete(`/favorites/${coworkingId}`);
    return response.data;
};