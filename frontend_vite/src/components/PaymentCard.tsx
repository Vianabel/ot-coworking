import React, { useState } from 'react';
import {
    Card,
    CardContent,
    Typography,
    CardActions,
    Button,
    Snackbar,
    Alert,
    Box,
    Chip,
} from '@mui/material';
import { PaymentItem } from '../types/PaymentItem';
import { cancelPayment, getCoworkingId, getReceipt } from '../api/rental';
import { generateQRCode } from '../api/qrCode';
import ConfirmCancelDialog from './ConfirmCancelDialog';
import QRCodeModal from './QRCodeModal';
import { useNavigate } from 'react-router-dom';
import QrCodeIcon from '@mui/icons-material/QrCode';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import RepeatIcon from '@mui/icons-material/Repeat';

interface PaymentCardProps {
    payment: PaymentItem;
    onCancelSuccess?: () => void;
    onReceiptSuccess?: (receiptData: any) => void;
    onExtend?: () => void;
    onRentAgain?: () => void;
}

const PaymentCard: React.FC<PaymentCardProps> = ({
                                                     payment,
                                                     onCancelSuccess,
                                                     onReceiptSuccess,
                                                     onExtend,
                                                     onRentAgain,
                                                 }) => {
    const [openConfirm, setOpenConfirm] = useState<boolean>(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [qrModalOpen, setQrModalOpen] = useState<boolean>(false);
    const [qrCodeData, setQrCodeData] = useState<any>(null);
    const [loadingQR, setLoadingQR] = useState<boolean>(false);
    const navigate = useNavigate();

    const hasPaymentId = !!payment.paymentId;

    const handleGetQRCode = async () => {
        if (!hasPaymentId) {
            setErrorMessage('QR-код недоступен для этой аренды');
            return;
        }
        setLoadingQR(true);
        try {
            const qrData = await generateQRCode(payment.paymentId!);
            setQrCodeData(qrData);
            setQrModalOpen(true);
        } catch (error) {
            console.error('Ошибка получения QR-кода:', error);
            setErrorMessage('Не удалось сгенерировать QR-код');
        } finally {
            setLoadingQR(false);
        }
    };

    const handleCancel = async () => {
        if (!hasPaymentId) {
            setErrorMessage('Отмена недоступна для этой аренды');
            return;
        }
        try {
            await cancelPayment(payment.paymentId!);
            if (onCancelSuccess) onCancelSuccess();
        } catch (error: any) {
            setErrorMessage(error.response?.data?.message || 'Ошибка отмены аренды');
        }
    };

    const handleCancelClick = () => setOpenConfirm(true);
    const handleConfirmClose = (confirm: boolean) => {
        setOpenConfirm(false);
        if (confirm) handleCancel();
    };

    const handleGetReceipt = async () => {
        if (!hasPaymentId) {
            setErrorMessage('Чек недоступен для этой аренды');
            return;
        }
        try {
            const receiptData = await getReceipt(payment.paymentId!);
            const extendedReceipt = {
                ...receiptData,
                dateOfRent: payment.dateOfRent,
                timeStart: payment.timeStart,
                timeEnd: payment.timeEnd,
            };
            if (onReceiptSuccess) onReceiptSuccess(extendedReceipt);
        } catch (error) {
            console.error('Ошибка получения чека:', error);
            setErrorMessage('Не удалось получить чек');
        }
    };

    const handleRentNow = async () => {
        if (!hasPaymentId) {
            setErrorMessage('Не удалось определить коворкинг');
            return;
        }
        const coworkingId = await getCoworkingId(payment.paymentId!);
        if (coworkingId) {
            navigate(`/coworkings/${coworkingId}`);
        }
    };

    const isCurrent = payment.isCurrent;

    const canCancel =
        hasPaymentId &&
        payment.status !== 'canceled' &&
        payment.status !== 'refunded' &&
        new Date(payment.dateOfRent) > new Date(new Date().setHours(0, 0, 0, 0));

    return (
        <>
            <Card sx={{ mb: 2, borderRadius: 2, boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }}>
                <CardContent>
                    <Box display="flex" justifyContent="space-between" alignItems="flex-start">
                        <Typography variant="h6" gutterBottom fontWeight={600}>
                            {payment.coworkingName}
                        </Typography>
                        {isCurrent && (
                            <Chip label="Активна" color="success" size="small" sx={{ fontWeight: 600 }} />
                        )}
                    </Box>
                    <Typography variant="body2" color="text.secondary">
                        Дата аренды: {payment.dateOfRent.toLocaleDateString('ru-RU')}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                        Время: {payment.timeStart.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })} –{' '}
                        {payment.timeEnd.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}
                    </Typography>
                    <Typography variant="body2" fontWeight="bold" sx={{ mt: 1 }}>
                        Сумма: {payment.amount.toLocaleString('ru-RU')} ₽
                    </Typography>
                </CardContent>
                <CardActions sx={{ px: 2, pb: 2, flexWrap: 'wrap', gap: 1 }}>
                    <Button
                        variant="outlined"
                        size="small"
                        onClick={handleGetReceipt}
                        disabled={!hasPaymentId}
                    >
                        Получить чек
                    </Button>
                    <Button
                        variant="outlined"
                        size="small"
                        onClick={handleGetQRCode}
                        disabled={loadingQR || !hasPaymentId}
                        startIcon={<QrCodeIcon />}
                    >
                        {loadingQR ? '...' : 'QR-код'}
                    </Button>

                    {isCurrent && onExtend && hasPaymentId && (
                        <Button
                            variant="contained"
                            color="primary"
                            size="small"
                            onClick={onExtend}
                            startIcon={<AccessTimeIcon />}
                        >
                            Продлить
                        </Button>
                    )}

                    {!isCurrent && onRentAgain && (
                        <Button
                            variant="contained"
                            color="secondary"
                            size="small"
                            onClick={onRentAgain}
                            startIcon={<RepeatIcon />}
                        >
                            Арендовать ещё раз
                        </Button>
                    )}

                    {!isCurrent && !onRentAgain && (
                        <Button
                            variant="outlined"
                            size="small"
                            onClick={handleRentNow}
                            disabled={!hasPaymentId}
                        >
                            Арендовать ещё раз
                        </Button>
                    )}

                    {canCancel && (
                        <Button
                            variant="contained"
                            color="error"
                            size="small"
                            onClick={handleCancelClick}
                        >
                            Отменить
                        </Button>
                    )}
                </CardActions>
            </Card>

            <ConfirmCancelDialog open={openConfirm} onClose={handleConfirmClose} />

            {qrCodeData && hasPaymentId && (
                <QRCodeModal
                    open={qrModalOpen}
                    onClose={() => setQrModalOpen(false)}
                    payment={{
                        paymentId: payment.paymentId!,
                        coworkingName: payment.coworkingName,
                        dateOfRent: payment.dateOfRent.toISOString(),
                        timeStart: payment.timeStart.toISOString(),
                        timeEnd: payment.timeEnd.toISOString(),
                        amount: payment.amount,
                    }}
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