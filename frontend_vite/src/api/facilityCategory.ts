import api from './api';
import {
    FacilityCategory,
    CreateFacilityCategoryDto,
    UpdateFacilityCategoryDto,
} from '../types/facilityCategory';

export const fetchFacilityCategories = async (): Promise<FacilityCategory[]> => {
    const response = await api.get('/facility-categories');
    return response.data;
};

export const fetchFacilityCategoryById = async (id: number): Promise<FacilityCategory> => {
    const response = await api.get(`/facility-categories/${id}`);
    return response.data;
};

export const addFacilityCategory = async (
    dto: CreateFacilityCategoryDto
): Promise<FacilityCategory> => {
    const response = await api.post('/facility-categories', dto);
    return response.data;
};

export const updateFacilityCategory = async (
    id: number,
    dto: UpdateFacilityCategoryDto
): Promise<FacilityCategory> => {
    const response = await api.put(`/facility-categories/${id}`, dto);
    return response.data;
};

export const deleteFacilityCategory = async (id: number): Promise<{ message: string }> => {
    const response = await api.delete(`/facility-categories/${id}`);
    return response.data;
};
