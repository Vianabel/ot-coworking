import api from './api';
import {
    FacilityType,
    CreateFacilityTypeDto,
    UpdateFacilityTypeDto,
} from '../types/facilityType';

export const fetchFacilityTypes = async (): Promise<FacilityType[]> => {
    const response = await api.get('/facility-types');
    return response.data;
};

export const fetchFacilityTypeById = async (id: number): Promise<FacilityType> => {
    const response = await api.get(`/facility-types/${id}`);
    return response.data;
};

export const addFacilityType = async (
    dto: CreateFacilityTypeDto
): Promise<FacilityType> => {
    const response = await api.post('/facility-types', dto);
    return response.data;
};

export const updateFacilityType = async (
    id: number,
    dto: UpdateFacilityTypeDto
): Promise<FacilityType> => {
    const response = await api.put(`/facility-types/${id}`, dto);
    return response.data;
};

export const deleteFacilityType = async (
    id: number
): Promise<{ message: string }> => {
    const response = await api.delete(`/facility-types/${id}`);
    return response.data;
};
