import api from './api';
import {Coworking, CreateCoworkingDto, UpdateCoworkingDto} from '../types/coworking';

export const fetchCoworkings = async (page: number = 1, limit: number = 12) => {
    const response = await api.get(`/coworkings`, {
        params: { page, limit }
    });
    return response.data;
};

export const fetchAllCoworkings = async () => {
    const response = await api.get(`/coworkings/all`);
    console.log(response.data)
    return response.data;
};

export const fetchFilteredCoworkings = async (filters: any, page: number, limit: number) => {
    const params: Record<string, string> = {};

    if (filters.capacity !== undefined && filters.capacity !== 0) {
        params.capacity = filters.capacity.toString();
    }
    if (filters.minPrice !== undefined && filters.minPrice !== 0) {
        params.minPrice = filters.minPrice.toString();
    }
    if (filters.maxPrice !== undefined && filters.maxPrice !== 10000) {
        params.maxPrice = filters.maxPrice.toString();
    }
    if (filters.city) {
        params.city = filters.city;
    }
    if (filters.categoryId !== undefined) {
        params.categoryId = filters.categoryId.toString();
    }
    if (filters.facilityTypeIds?.length) {
        params.facilityTypeIds = filters.facilityTypeIds.join(',');
    }

    if (filters.status !== undefined) {
        params.status = filters.status.toString();
    }

    if (filters.sort) {
        params.sort = filters.sort;
    }

    params.page = page.toString();
    params.limit = limit.toString();

    try {
        const response = await api.get(`/coworkings/filter`, { params });
        console.log(response);
        console.log(filters);
        console.log(params);
        return response.data;
    } catch (error) {
        console.error('Ошибка фильтрации:', error);
        throw error;
    }
};


export const fetchCoworkingById = async (id: number): Promise<Coworking> => {
    const response = await api.get(`/coworkings/${id}`);
    return response.data;
};

export const addCoworking = async (dto: CreateCoworkingDto): Promise<Coworking> => {
    console.log(dto);
    const response = await api.post('/coworkings', dto);
    return response.data;
};

export const copyCoworking = async (id: number, locationId: number): Promise<Coworking> => {
    const response = await api.post(`/coworkings/${id}/copy`, { locationId });
    return response.data;
};

export const updateCoworking = async (id: number, dto: UpdateCoworkingDto): Promise<Coworking> => {
    console.log(dto);
    if (new Date(dto.closingTime) <= new Date(dto.openingTime)) {
        alert("Время закрытия должно быть позже времени открытия");
    }
    const response = await api.put(`/coworkings/${id}`, dto);
    console.log(response);
    return response.data;
};

export const deleteCoworking = async (id: number): Promise<{ message: string }> => {
    const response = await api.delete(`/coworkings/${id}`);
    return response.data;
};