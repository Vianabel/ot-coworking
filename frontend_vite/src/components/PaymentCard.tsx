// components/PaymentCard.tsx
import React, { useState } from 'react';
import {
    Card,
    CardContent,
    Typography,
    CardActions,
    Button,
    Snackbar,
    Alert,
    Box
} from '@mui/material';
import { PaymentItem } from '../types/PaymentItem';
import { cancelPayment, getCoworkingId, getReceipt } from '../api/rental';
import { generateQRCode } from '../api/qrCode';
import ConfirmCancelDialog from './ConfirmCancelDialog';
import QRCodeModal from './QRCodeModal';
import { useNavigate } from "react-router-dom";
import QrCodeIcon from '@mui/icons-material/QrCode';

interface PaymentCardProps {
    payment: PaymentItem;
    onCancelSuccess?: (paymentId: string) => void;
    onReceiptSuccess?: (receiptData: any) => void;
}

const PaymentCard: React.FC<PaymentCardProps> = ({ payment, onCancelSuccess, onReceiptSuccess }) => {
    const [openConfirm, setOpenConfirm] = useState<boolean>(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [qrModalOpen, setQrModalOpen] = useState<boolean>(false);
    const [qrCodeData, setQrCodeData] = useState<any>(null);
    const [loadingQR, setLoadingQR] = useState<boolean>(false);
    const navigate = useNavigate();

    const handleGetQRCode = async () => {
        setLoadingQR(true);
        try {
            const qrData = await generateQRCode(payment.paymentId);
            setQrCodeData(qrData);
            setQrModalOpen(true);
        } catch (error) {
            console.error('Ошибка получения QR-кода:', error);
            setErrorMessage('Не удалось сгенерировать QR-код');
        } finally {
            setLoadingQR(false);
        }
    };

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
            setErrorMessage(error.response?.data?.message || 'Ошибка отмены аренды');
        }
    };

    const handleCancelClick = () => {
        setOpenConfirm(true);
    };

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
            <Card sx={{ marginBottom: 2 }}>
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
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                        <Button
                            variant="contained"
                            color="primary"
                            onClick={handleGetReceipt}
                            size="small"
                        >
                            Получить чек
                        </Button>
                        <Button
                            variant="contained"
                            color="secondary"
                            onClick={handleGetQRCode}
                            disabled={loadingQR}
                            startIcon={<QrCodeIcon />}
                            size="small"
                        >
                            {loadingQR ? 'Загрузка...' : 'QR-код'}
                        </Button>
                        <Button
                            variant="contained"
                            color="inherit"
                            onClick={handleRentNow}
                            size="small"
                        >
                            Арендовать ещё раз
                        </Button>
                        <Button
                            variant="contained"
                            color="error"
                            onClick={handleCancelClick}
                            size="small"
                        >
                            Отменить аренду
                        </Button>
                    </Box>
                </CardActions>
            </Card>

            <ConfirmCancelDialog open={openConfirm} onClose={handleConfirmClose}/>

            {qrCodeData && (
                <QRCodeModal
                    open={qrModalOpen}
                    onClose={() => setQrModalOpen(false)}
                    payment={payment}
                    qrData={qrCodeData}
                />
            )}

            <Snackbar
                anchorOrigin={{ vertical: 'top', horizontal: 'left' }}
                open={Boolean(errorMessage)}
                autoHideDuration={4000}
                onClose={() => setErrorMessage(null)}
            >
                <Alert onClose={() => setErrorMessage(null)} severity="error" sx={{ width: '100%' }}>
                    {errorMessage}
                </Alert>
            </Snackbar>
        </>
    );
};

export default PaymentCard;