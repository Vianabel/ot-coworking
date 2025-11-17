import { Coworking } from './coworking';

export interface Favorite {
    id: number;
    userId: string;
    coworkingId: number;
    createdAt: string;
    Coworking?: Coworking;
}

export interface CreateFavoriteDto {
    coworkingId: number;
}

export interface DeleteFavoriteDto {
    coworkingId: number;
}