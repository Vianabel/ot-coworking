import api from './api';
import { Feedback, FeedbackDto, FeedbackPagination } from '../types/feedback';

export const fetchFeedbacks = async (
    coworkingId: number,
    page: number = 1,
    limit: number = 10
): Promise<FeedbackPagination> => {
    const response = await api.get(`/feedback/coworking/${coworkingId}`, {
        params: { page, limit }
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
    const response = await api.delete(`/feedback/${feedbackId}`);
    return response.data;
};