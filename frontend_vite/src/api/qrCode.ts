import api from './api';

export interface QRCodeData {
    signedData: string;
    accessCode: string;
}

export const generateQRCode = async (paymentId: string): Promise<QRCodeData> => {
    const response = await api.get(`/payments/${paymentId}/qr-code`);
    return response.data;
};

export const validateQRCode = async (signedData: string) => {
    const response = await api.post('/payments/validate-qr', { signedData });
    return response.data;
};

export const validateAccessCode = async (accessCode: string) => {
    const response = await api.post('/payments/validate-code', { accessCode });
    return response.data;
};