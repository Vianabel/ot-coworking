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

export const createFeedback = async (
    coworkingId: number,
    dto: FeedbackDto
): Promise<Feedback> => {
    const response = await api.post(`/feedback/coworking/${coworkingId}`, dto);
    return response.data;
};

export const updateFeedback = async (
    feedbackId: number,
    dto: FeedbackDto
): Promise<Feedback> => {
    const response = await api.patch(`/feedback/${feedbackId}`, dto);
    return response.data;
};

export const deleteFeedback = async (
    feedbackId: number
): Promise<{ message: string }> => {
    const response = await api.post(`/feedback/${feedbackId}`);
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