import api from './api';

export const createRental = async (coworkingId: number, data: {
    dateOfRent: Date;
    timeStart: Date;
    timeEnd: Date;
}) => {
    const response = await api.post(`/payments/${coworkingId}`, data);
    return response.data;
};

export const checkAvailability = async (coworkingId: number, start: Date, end: Date) => {
    const response = await api.get(`/payments/availability/${coworkingId}`, {
        params: {
            start: start.toISOString(),
            end: end.toISOString()
        }
    });
    return response.data;
};

export const getAvailableDates = async (coworkingId: number, start: Date, end: Date) => {
    const response = await api.get(`/payments/availability-dates/${coworkingId}`, {
        params: {
            start: start.toISOString(),
            end: end.toISOString()
        }
    });
    return response.data;
};

export const getReceipt = async (paymentId: string) => {
    const response = await api.get(`/payments/${paymentId}/receipt`);
    return response.data;
};

export const getCoworkingId = async (paymentId: string) => {
    const response = await api.get(`/payments/${paymentId}/coworking`);
    return response.data;
};

export const cancelPayment = async (paymentId: string) => {
    const response = await api.patch(`/payments/${paymentId}/cancel`);
    return response.data;
};

export const getClientPayments = async (
    page: number = 1,
    pageSize: number = 6
): Promise<{ items: PaymentItem[]; totalCount: number }> => {
    const response = await api.get('/payments', {
        params: { page, pageSize },
    });
    return response.data;
};
