import api from './api';
import { PaymentItem } from '../types/PaymentItem';

export const createRental = async (coworkingId: number, data: {
    dateOfRent: Date;
    timeStart: Date;
    timeEnd: Date;
}) => {
    const response = await api.post(`/payments/${coworkingId}`, data);
    return response.data;
};

export const createMultiDayRental = async (coworkingId: number, data: {
    dates: Date[];
    timeStart: number;
    timeEnd: number;
}) => {
    const response = await api.post(`/payments/multi-day/${coworkingId}`, data);
    return response.data;
};

export const checkAvailabilityForDateRange = async (
    coworkingId: number,
    dates: Date[],
    timeStart: number,
    timeEnd: number,
) => {
    const response = await api.post(`/payments/availability-range/${coworkingId}`, {
        dates: dates.map(d => d.toISOString()),
        timeStart,
        timeEnd,
    });
    return response.data;
};

export const requestPartialRefund = async (paymentId: string, cancellationDate: Date) => {
    const response = await api.post(`/payments/${paymentId}/partial-refund`, {
        cancellationDate: cancellationDate.toISOString(),
    });
    return response.data;
};

export const checkAvailability = async (
    coworkingId: number,
    start: Date,
    end: Date,
    excludeRentalId?: number,
) => {
    const params: any = {
        start: start.toISOString(),
        end: end.toISOString(),
    };
    if (excludeRentalId) {
        params.excludeRentalId = excludeRentalId;
    }
    const response = await api.get(`/payments/availability/${coworkingId}`, { params });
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

export const extendRental = async (paymentId: string, newEndTime: Date) => {
    const response = await api.post(`/payments/${paymentId}/extend`, { newEndTime });
    return response.data;
};

export const expandBackwardRental = async (paymentId: string, newStartTime: Date) => {
    const response = await api.post(`/payments/${paymentId}/expand-backward`, { newStartTime });
    return response.data;
};

export const extendRentalForDay = async (paymentId: string, date: Date, newEndTime: Date) => {
    const response = await api.post(`/payments/${paymentId}/extend-day`, { date, newEndTime });
    return response.data;
};

export const expandBackwardRentalForDay = async (paymentId: string, date: Date, newStartTime: Date) => {
    const response = await api.post(`/payments/${paymentId}/expand-backward-day`, { date, newStartTime });
    return response.data;
};

export const getUserRentals = async (
    page: number = 1,
    pageSize: number = 6,
    filters?: {
        isCurrent?: boolean;
        search?: string;
        dateFrom?: Date;
        dateTo?: Date;
    }
): Promise<{ items: PaymentItem[]; totalCount: number }> => {
    const params: any = {
        page,
        pageSize,
        _t: Date.now()
    };
    if (filters?.isCurrent !== undefined) params.isCurrent = filters.isCurrent;
    if (filters?.search) params.search = filters.search;
    if (filters?.dateFrom) params.dateFrom = filters.dateFrom.toISOString();
    if (filters?.dateTo) params.dateTo = filters.dateTo.toISOString();

    const response = await api.get('/payments', { params });
    const { items, totalCount } = response.data;

    const parsedItems: PaymentItem[] = items.map((item: any) => ({
        rentalId: item.rentalId,
        coworkingId: item.coworkingId,
        coworkingName: item.coworkingName,
        pricePerHour: item.pricePerHour,
        dateOfRent: item.dateOfRent ? new Date(item.dateOfRent) : new Date(0),
        timeStart: item.timeStart ? new Date(item.timeStart) : new Date(0),
        timeEnd: item.timeEnd ? new Date(item.timeEnd) : new Date(0),
        amount: item.amount ?? 0,
        paymentId: item.paymentId ?? null,
        payments: (item.payments || []).map((p: any) => ({
            paymentId: p.paymentId,
            amount: p.amount,
            createdAt: new Date(p.createdAt),
            receiptId: p.receiptId,
            metadata: typeof p.metadata === 'string' ? JSON.parse(p.metadata) : p.metadata,
        })),
        status: item.status ?? 'unknown',
        isCurrent: item.isCurrent ?? false,
        isMultiDay: item.isMultiDay ?? false,
        userId: item.userId,
    }));

    return { items: parsedItems, totalCount };
};