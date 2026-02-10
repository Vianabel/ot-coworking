import api from './api';
import { Feedback, FeedbackDto, FeedbackPagination } from '../types/feedback';

export const fetchFeedbacks = async (
    coworkingId: number,
    page: number = 1,
    limit: number = 10,
    search?: string,
    userName?: string,
): Promise<FeedbackPagination> => {
    const params: any = { page, limit };
    if (search) params.search = search;
    if (userName) params.userName = userName;

    const response = await api.get(`/feedback/coworking/${coworkingId}`, {
        params
    });
    return response.data;
};

export const createFeedbackWithMedia = async (
    coworkingId: number,
    formData: FormData
): Promise<Feedback> => {
    const response = await api.post(`/feedback/coworking/${coworkingId}/with-media`, formData, {
        headers: {
            'Content-Type': 'multipart/form-data',
        },
    });
    return response.data;
};

export const updateFeedbackWithMedia = async (
    feedbackId: number,
    formData: FormData
): Promise<Feedback> => {
    const response = await api.patch(`/feedback/${feedbackId}/with-media`, formData, {
        headers: {
            'Content-Type': 'multipart/form-data',
        },
    });
    return response.data;
};

export const deleteFeedback = async (
    feedbackId: number
): Promise<{ message: string }> => {
    const response = await api.delete(`/feedback/${feedbackId}`);
    return response.data;
};

export const toggleLike = async (
    feedbackId: number
): Promise<{
    message: string;
    action: 'added' | 'removed' | 'changed';
    type: 'LIKE' | 'DISLIKE';
    from?: 'LIKE' | 'DISLIKE';
    to?: 'LIKE' | 'DISLIKE';
}> => {
    const response = await api.post(`/feedback/${feedbackId}/toggle-like`);
    return response.data;
};

export const toggleDislike = async (
    feedbackId: number
): Promise<{
    message: string;
    action: 'added' | 'removed' | 'changed';
    type: 'LIKE' | 'DISLIKE';
    from?: 'LIKE' | 'DISLIKE';
    to?: 'LIKE' | 'DISLIKE';
}> => {
    const response = await api.post(`/feedback/${feedbackId}/toggle-dislike`);
    return response.data;
};

export const canLeaveFeedback = async (
    coworkingId: number
): Promise<boolean> => {
    try {
        const response = await api.get<boolean>(`/feedback/canleave/${coworkingId}`);
        return response.data;
    } catch (error) {
        console.error('Error checking if can leave feedback:', error);
        return false;
    }
};