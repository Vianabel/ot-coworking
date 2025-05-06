import api from './api';
import {Coworking, CreateCoworkingDto, UpdateCoworkingDto} from '../types/coworking';
import axios from "axios";

export const fetchCoworkings = async (page: number = 1, limit: number = 12) => {
    const response = await api.get(`/coworkings`, {
        params: { page, limit }
    });
    return response.data;
};

export const fetchAllCoworkings = async () => {
    const response = await api.get(`/coworkings/all`);
    return response.data;
};

export const fetchFilteredCoworkings = async (filters: any, page: number, limit: number) => {
    const params: Record<string, string> = {};

    if (filters.capacity !== undefined) params.capacity = filters.capacity.toString();
    if (filters.minPrice !== undefined) params.minPrice = filters.minPrice.toString();
    if (filters.maxPrice !== undefined) params.maxPrice = filters.maxPrice.toString();
    if (filters.city) params.city = filters.city;
    if (filters.categoryId !== undefined) params.categoryId = filters.categoryId.toString();
    if (filters.facilityTypeIds?.length) params.facilityTypeIds = filters.facilityTypeIds.join(',');

    params.page = page.toString();
    params.limit = limit.toString();

    try {
        const response = await api.get(`/coworkings/filter`, { params });
        return response.data;
    } catch (error) {
        console.error('Filter error:', error);
        throw error;
    }
};

export const fetchCoworkingById = async (id: number): Promise<Coworking> => {
    const response = await api.get(`/coworkings/${id}`);
    return response.data;
};

export const addCoworking = async (dto: CreateCoworkingDto): Promise<Coworking> => {
    const response = await api.post('/coworkings', dto);
    return response.data;
};

export const updateCoworking = async (id: number, dto: UpdateCoworkingDto): Promise<Coworking> => {
    const response = await api.put(`/coworkings/${id}`, dto);
    return response.data;
};

export const deleteCoworking = async (id: number): Promise<{ message: string }> => {
    const response = await api.delete(`/coworkings/${id}`);
    return response.data;
};