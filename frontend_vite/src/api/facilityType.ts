import api from './api';
import {
    FacilityType,
    CreateFacilityTypeDto,
    UpdateFacilityTypeDto,
    CoworkingFacility, FacilityTypePagination,
} from '../types/facilityType';

export const fetchAllFacilityTypes = async (): Promise<FacilityType[]> => {
    const response = await api.get('/facility-types/all');
    return response.data;
};

export const fetchFacilityTypes = async (
    page: number = 1,
    limit: number = 12,
    categoryId?: number
): Promise<FacilityTypePagination> => {
    const params: any = { page, limit };
    if (categoryId) params.categoryId = categoryId;

    const response = await api.get('/facility-types', { params });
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

export const fetchCoworkingFacilities = async (coworkingId: number): Promise<CoworkingFacility[]> => {
    const response = await api.get(`/facility-types/coworking/${coworkingId}`);
    return response.data.map((item: any) => ({
        id: item.id,
        quantity: item.quantity,
        coworkingId: item.coworkingId,
        facilityTypeId: item.facilityTypeId,
        FacilityType: {
            id: item.FacilityType.id,
            facilityCategoryId: item.FacilityType.facilityCategoryId,
            FacilityCategory: item.FacilityType.FacilityCategory,
            Properties: item.FacilityType.Properties
        }
    }));
};

export const addFacilityToCoworking = async (dto: { coworkingId: number, facilityTypeId: number, quantity: number }) => {
    const response = await api.post('/facility-types/coworking', dto);
    return response.data;
};

export const updateFacilityQuantity = async (dto: { coworkingId: number, facilityTypeId: number, newQuantity: number }) => {
    const response = await api.put('/facility-types/coworking/quantity', dto);
    return response.data;
};

export const deleteFacilityFromCoworking = async (coworkingId: number, facilityTypeId: number) => {
    const response = await api.delete(`/facility-types/coworking/${coworkingId}/${facilityTypeId}`);
    return response.data;
};
