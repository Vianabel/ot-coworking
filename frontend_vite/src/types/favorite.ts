import { Coworking } from './coworking';

export interface Favorite {
    id: number;
    userId: string;
    coworkingId: number;
    createdAt: string;
    Coworking?: Coworking;
}

export interface FavoritePaginatedResponse {
    data: Favorite[];
    total: number;
    page: number;
    totalPages: number;
}

export interface CreateFavoriteDto {
    coworkingId: number;
}

export interface DeleteFavoriteDto {
    coworkingId: number;
}