import api from './api';
import {
    FacilityProperty,
    CreateFacilityPropertyDto,
    UpdateFacilityPropertyDto,
} from '../types/facilityProperty';
import axios from "axios";

export const fetchPropertiesByFacilityType = async (facilityTypeId: number): Promise<FacilityProperty[]> => {
    try {
        const response = await api.get(`/properties/${facilityTypeId}`);
        return response.data;
    } catch (error) {
        // Если получаем 400 и это означает "нет свойств", возвращаем пустой массив
        if (axios.isAxiosError(error) && error.response?.status === 400) {
            return [];
        }
        throw error;
    }
};

export const fetchPropertyById = async (propertyId: number): Promise<FacilityProperty> => {
    const response = await api.get(`/properties/item/${propertyId}`);
    return response.data;
};

export const addFacilityProperty = async (
    dto: CreateFacilityPropertyDto
): Promise<FacilityProperty> => {
    const response = await api.post('/properties', dto);
    return response.data;
};

export const updateFacilityProperty = async (
    id: number,
    dto: UpdateFacilityPropertyDto
): Promise<FacilityProperty> => {
    const response = await api.put(`/properties/${id}`, dto);
    return response.data;
};

export const deleteFacilityProperty = async (
    id: number
): Promise<{ message: string }> => {
    const response = await api.delete(`/properties/${id}`);
    return response.data;
};
