import api from './api';
import { Location, CreateLocationDto, UpdateLocationDto } from '../types/location';

export const fetchLocations = async (): Promise<Location[]> => {
    const response = await api.get('/locations');
    return response.data;
};

export const fetchLocationById = async (id: number): Promise<Location> => {
    const response = await api.get(`/locations/${id}`);
    return response.data;
};

export const fetchFreeLocations = async (): Promise<Location[]> => {
    const response = await api.get('/locations/free');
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
