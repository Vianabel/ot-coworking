import api from './api';
import { Location, CreateLocationDto, UpdateLocationDto } from '../types/location';

export const fetchLocations = async (
    page: number = 1,
    limit: number = 8,
    search?: string
): Promise<{
    data: Location[];
    total: number;
    page: number;
    totalPages: number;
}> => {
    const response = await api.get('/locations', {
        params: {
            page,
            limit,
            search: search?.trim() || undefined
        }
    });
    return response.data;
};

export const fetchLocationsForMap = async (bounds?: string) => {
    const response = await api.get(`/locations/map`, {
        params: bounds ? { bounds } : {}
    });
    return response.data;
};

export const fetchCitiesForFilter = async () => {
    const response = await api.get(`/locations/cities`);
    return response.data;
};

export const fetchLocationById = async (id: number): Promise<Location> => {
    const response = await api.get(`/locations/${id}`);
    return response.data;
};

export const fetchFreeLocations = async (coworkingId: number): Promise<Location[]> => {
    const response = await api.get(`/locations/free/${coworkingId}`);
    return response.data;
};

export const fetchFreeLocationsForNew = async (): Promise<Location[]> => {
    const response = await api.get(`/locations/free-new`);
    return response.data;
};

export const addLocation = async (
    dto: CreateLocationDto
): Promise<Location> => {
    const response = await api.post('/locations', dto);
    return response.data;
};

export const updateLocation = async (
    id: number,
    dto: UpdateLocationDto
): Promise<Location> => {
    const response = await api.put(`/locations/${id}`, dto);
    return response.data;
};

export const deleteLocation = async (
    id: number
): Promise<{ message: string }> => {
    const response = await api.delete(`/locations/${id}`);
    return response.data;
};
