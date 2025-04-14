import api from './api';
import {Coworking, CreateCoworkingDto, UpdateCoworkingDto} from '../types/coworking';

export const fetchCoworkings = async (): Promise<Coworking[]> => {
    const response = await api.get('/coworkings');
    return response.data;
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