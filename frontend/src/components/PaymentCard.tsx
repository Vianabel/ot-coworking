import React from 'react';
import { Card, CardContent, Typography, CardActions, Button } from '@mui/material';
import { PaymentItem } from '../types/PaymentItem';
import { cancelPayment, getReceipt } from '../api/rental';

interface PaymentCardProps {
    payment: PaymentItem;
    onCancelSuccess?: (paymentId: string) => void;
    onReceiptSuccess?: (receiptData: any) => void;
}

const PaymentCard: React.FC<PaymentCardProps> = ({ payment, onCancelSuccess, onReceiptSuccess }) => {
    const handleCancel = async () => {
        console.log('Отмена аренды для paymentId:', payment.paymentId);
        try {
            const res = await cancelPayment(payment.paymentId);
            console.log('Cancel response:', res);
            if (onCancelSuccess) {
                onCancelSuccess(payment.paymentId);
            }
        } catch (error) {
            console.error('Ошибка отмены аренды:', error);
        }
    };

    const handleGetReceipt = async () => {
        console.log('Получить чек для paymentId:', payment.paymentId);
        try {
            const receiptData = await getReceipt(payment.paymentId);
            console.log('Receipt data:', receiptData);
            if (onReceiptSuccess) {
                onReceiptSuccess(receiptData);
            }
        } catch (error) {
            console.error('Ошибка получения чека:', error);
        }
    };

    return (
        <Card sx={{ marginBottom: 2 }}>
            <CardContent>
                <Typography variant="h6" gutterBottom>
                    {payment.coworkingName}
                </Typography>
                <Typography variant="body2">
                    Дата аренды: {new Date(payment.dateOfRent).toLocaleDateString()}
                </Typography>
                <Typography variant="body2">
                    Время начала: {new Date(payment.timeStart).toLocaleTimeString()}
                </Typography>
                <Typography variant="body2">
                    Время окончания: {new Date(payment.timeEnd).toLocaleTimeString()}
                </Typography>
                <Typography variant="body2">
                    Сумма: {payment.amount} руб.
                </Typography>
            </CardContent>
            <CardActions>
                <Button variant="contained" color="error" onClick={handleCancel}>
                    Отменить аренду
                </Button>
                <Button variant="contained" color="primary" onClick={handleGetReceipt}>
                    Получить чек
                </Button>
            </CardActions>
        </Card>
    );
};

export default PaymentCard;
