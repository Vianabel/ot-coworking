import api from './api';
import {
    Category,
    CreateCategoryDto,
    UpdateCategoryDto
} from '../types/category';

export const fetchCategories = async (): Promise<Category[]> => {
    const response = await api.get('/categories');
    return response.data;
};

export const fetchCategoryById = async (id: number): Promise<Category> => {
    const response = await api.get(`/categories/${id}`);
    return response.data;
};

export const addCategory = async (dto: CreateCategoryDto): Promise<Category> => {
    const response = await api.post('/categories', dto);
    return response.data;
};

export const updateCategory = async (id: number, dto: UpdateCategoryDto): Promise<Category> => {
    const response = await api.put(`/categories/${id}`, dto);
    return response.data;
};

export const deleteCategory = async (id: number): Promise<{ message: string }> => {
    const response = await api.delete(`/categories/${id}`);
    return response.data;
};
