import React, {useState} from 'react';
import {Card, CardContent, Typography, CardActions, Button, Snackbar, Alert} from '@mui/material';
import {PaymentItem} from '../types/PaymentItem';
import {cancelPayment, getCoworkingId, getReceipt} from '../api/rental';
import ConfirmCancelDialog from './ConfirmCancelDialog';
import {useNavigate} from "react-router-dom";

interface PaymentCardProps {
    payment: PaymentItem;
    onCancelSuccess?: (paymentId: string) => void;
    onReceiptSuccess?: (receiptData: any) => void;
}

const PaymentCard: React.FC<PaymentCardProps> = ({payment, onCancelSuccess, onReceiptSuccess}) => {
    // Состояние для открытия диалога подтверждения отмены аренды
    const [openConfirm, setOpenConfirm] = useState<boolean>(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const navigate = useNavigate();

    // Функция, вызываемая после подтверждения отмены
    const handleDeleteCancel = async () => {
        console.log('Отмена аренды для paymentId:', payment.paymentId);
        try {
            const res = await cancelPayment(payment.paymentId);
            console.log('Cancel response:', res);
            if (onCancelSuccess) {
                onCancelSuccess(payment.paymentId);
            }
        } catch (error: any) {
            console.log(error)
            setErrorMessage(error.response.data.message || 'Ошибка отмены аренды');
        }
    };

    // При клике на кнопку «Отменить аренду» открываем диалог подтверждения
    const handleCancelClick = () => {
        setOpenConfirm(true);
    };

    // Обработчик закрытия диалога: если confirm === true – вызываем отмену
    const handleConfirmClose = (confirm: boolean) => {
        setOpenConfirm(false);
        if (confirm) {
            handleDeleteCancel();
        }
    };

    const handleGetReceipt = async () => {
        console.log('Получить чек для paymentId:', payment.paymentId);
        try {
            const receiptData = await getReceipt(payment.paymentId);
            // Расширяем данные чека, добавляя данные об аренде из платежа
            const extendedReceipt = {
                ...receiptData,
                dateOfRent: payment.dateOfRent,
                timeStart: payment.timeStart,
                timeEnd: payment.timeEnd,
            };
            console.log('Extended Receipt data:', extendedReceipt);
            if (onReceiptSuccess) {
                onReceiptSuccess(extendedReceipt);
            }
        } catch (error) {
            console.error('Ошибка получения чека:', error);
        }
    };

    const handleRentNow = async () => {
        const coworkingId = await getCoworkingId(payment.paymentId);
        console.log(coworkingId);
        if (coworkingId) {
            navigate(`/coworkings/${coworkingId}`);
        }
    }

    return (
        <>
            <Card sx={{marginBottom: 2}}>
                <CardContent>
                    <Typography variant="h6" gutterBottom>
                        Коворкинг {payment.coworkingName}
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
                    <Button variant="contained" color="primary" onClick={handleGetReceipt}>
                        Получить чек
                    </Button>
                    <Button variant="contained" color="inherit" onClick={handleRentNow}>
                        Арендовать ещё раз
                    </Button>
                    <Button variant="contained" color="error" onClick={handleCancelClick}>
                        Отменить аренду
                    </Button>
                </CardActions>
            </Card>
            <ConfirmCancelDialog open={openConfirm} onClose={handleConfirmClose}/>

            <Snackbar
                anchorOrigin={{vertical: 'top', horizontal: 'left'}}
                open={Boolean(errorMessage)}
                autoHideDuration={4000}
                onClose={() => setErrorMessage(null)}
            >
                <Alert onClose={() => setErrorMessage(null)} severity="error" sx={{width: '100%'}}>
                    {errorMessage}
                </Alert>
            </Snackbar>

        </>
    );
};

export default PaymentCard;
