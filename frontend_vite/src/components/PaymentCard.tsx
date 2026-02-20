import React, {useState} from 'react';
import {
    Card,
    CardContent,
    Typography,
    CardActions,
    Button,
    Snackbar,
    Alert,
    Box,
    MenuItem, Menu, LinearProgress
} from '@mui/material';
import {PaymentItem} from '../types/PaymentItem';
import {cancelPayment, getCoworkingId, getReceipt} from '../api/rental';
import {generateQRCode} from '../api/qrCode';
import ConfirmCancelDialog from './ConfirmCancelDialog';
import QRCodeModal from './QRCodeModal';
import {useNavigate} from 'react-router-dom';
import QrCodeIcon from '@mui/icons-material/QrCode';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import RepeatIcon from '@mui/icons-material/Repeat';
import { startOfDay } from 'date-fns';

interface PaymentCardProps {
    payment: PaymentItem;
    onCancelSuccess?: () => void;
    onReceiptSuccess?: (receiptData: any) => void;
    onAdjust?: () => void;
    onRentAgain?: () => void;
}

const PaymentCard: React.FC<PaymentCardProps> = ({
                                                     payment,
                                                     onCancelSuccess,
                                                     onReceiptSuccess,
                                                     onAdjust,
                                                     onRentAgain,
                                                 }) => {
    const [openConfirm, setOpenConfirm] = useState<boolean>(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [qrModalOpen, setQrModalOpen] = useState<boolean>(false);
    const [qrCodeData, setQrCodeData] = useState<any>(null);
    const [loadingQR, setLoadingQR] = useState<boolean>(false);
    const navigate = useNavigate();

    const [selectedPaymentId, setSelectedPaymentId] = useState<string | null>(null);
    const [receiptAnchorEl, setReceiptAnchorEl] = useState<null | HTMLElement>(null);

    const hasPaymentId = !!payment.paymentId;

    // Извлекаем ежедневное время для мульти-аренды из ВСЕХ платежей
    let dailyStartHour: number | undefined;
    let dailyEndHour: number | undefined;
    let dailyUpdates: any[] = [];

    if (payment.isMultiDay && payment.payments) {
        for (const p of payment.payments) {
            // Парсим metadata если это строка
            let metadata = p.metadata;
            if (typeof metadata === 'string') {
                try {
                    metadata = JSON.parse(metadata);
                } catch (e) {
                    metadata = {};
                }
            }
            
            if (metadata) {
                if (metadata.dailyStartHour !== undefined && dailyStartHour === undefined) {
                    dailyStartHour = metadata.dailyStartHour;
                }
                if (metadata.dailyEndHour !== undefined && dailyEndHour === undefined) {
                    dailyEndHour = metadata.dailyEndHour;
                }
                if (Array.isArray(metadata.dailyUpdates)) {
                    dailyUpdates = [...dailyUpdates, ...metadata.dailyUpdates];
                }
            }
        }
    }

    const hasDayExtensions = dailyUpdates.length > 0;

    const handleReceiptMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
        setReceiptAnchorEl(event.currentTarget);
    };

    const handleReceiptMenuClose = () => {
        setReceiptAnchorEl(null);
    };

    const handleReceiptSelect = (paymentId: string) => {
        setSelectedPaymentId(paymentId);
        handleReceiptMenuClose();
        handleGetReceipt(paymentId);
    };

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

    const handleGetReceipt = async (paymentId: string) => {
        try {
            const receiptData = await getReceipt(paymentId);
            const extendedReceipt = {
                ...receiptData,
                dateOfRent: receiptData.dateOfRent || payment.dateOfRent,
                timeStart: receiptData.timeStart,
                timeEnd: receiptData.timeEnd,
                userId: payment.userId,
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
        startOfDay(payment.dateOfRent) > startOfDay(new Date());

    const formatDuration = (ms: number) => {
        const hours = Math.floor(ms / 3600000);
        const minutes = Math.floor((ms % 3600000) / 60000);
        return `${hours} ч ${minutes} мин`;
    };

    // Генерируем расписание по дням для мульти-аренды
    const generateDailySchedule = () => {
        if (!payment.isMultiDay || !dailyStartHour || !dailyEndHour) return null;

        const startDate = new Date(payment.timeStart);
        const endDate = new Date(payment.timeEnd);
        const days: Array<{
            start: Date;
            end: Date;
            startHour: number;
            endHour: number;
        }> = [];

        const current = new Date(startDate);
        while (current <= endDate) {
            const dateStr = current.toISOString().split('T')[0];
            const dayUpdate = dailyUpdates.find((u: any) => u.date.split('T')[0] === dateStr);
            
            days.push({
                start: new Date(current),
                end: new Date(current),
                startHour: dayUpdate?.newStart ?? dailyStartHour,
                endHour: dayUpdate?.newEnd ?? dailyEndHour,
            });
            current.setDate(current.getDate() + 1);
        }

        // Группируем последовательные дни с одинаковым временем
        const grouped: Array<{
            start: Date;
            end: Date;
            startHour: number;
            endHour: number;
        }> = [];

        if (days.length === 0) return null;

        let currentGroup = { ...days[0] };

        for (let i = 1; i < days.length; i++) {
            const day = days[i];
            const prevDay = days[i - 1];
            
            // Проверяем что день следующий и время такое же
            const nextDay = new Date(prevDay.start);
            nextDay.setDate(nextDay.getDate() + 1);
            const isNextDay = nextDay.toISOString().split('T')[0] === day.start.toISOString().split('T')[0];
            const sameTime = day.startHour === currentGroup.startHour && day.endHour === currentGroup.endHour;

            if (isNextDay && sameTime) {
                currentGroup.end = day.end;
            } else {
                grouped.push(currentGroup);
                currentGroup = { ...day };
            }
        }
        grouped.push(currentGroup);

        return grouped;
    };

    const dailySchedule = payment.isMultiDay ? generateDailySchedule() : null;

    return (
        <>
            <Card sx={{mb: 2, borderRadius: 2, boxShadow: '0 4px 12px rgba(0,0,0,0.08)'}}>
                <CardContent>
                    <Box display="flex" justifyContent="space-between" alignItems="flex-start">
                        <Typography variant="h6" gutterBottom fontWeight={600}>
                            {payment.coworkingName}
                        </Typography>
                    </Box>
                    <Typography variant="body2" color="text.secondary">
                        {payment.dateOfRent.toLocaleDateString('ru-RU') === payment.timeEnd.toLocaleDateString('ru-RU') ? (
                            <>
                                Дата аренды: {payment.dateOfRent.toLocaleDateString('ru-RU')}
                            </>
                        ) : (
                            <>
                                Период аренды: с {payment.dateOfRent.toLocaleDateString('ru-RU')} по {payment.timeEnd.toLocaleDateString('ru-RU')}
                            </>
                        )}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                        {dailySchedule && dailySchedule.length > 0 ? (
                            <Box>
                                {dailySchedule.map((group, idx) => {
                                    const startDate = group.start.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
                                    const endDate = group.end.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
                                    const dateRange = startDate === endDate 
                                        ? startDate 
                                        : `${startDate} – ${endDate}`;
                                    const timeRange = `${group.startHour.toString().padStart(2, '0')}:00 – ${group.endHour.toString().padStart(2, '0')}:00`;
                                    
                                    return (
                                        <Box key={idx} sx={{ mb: idx < dailySchedule.length - 1 ? 0.5 : 0 }}>
                                            <Typography variant="body2" color="text.secondary" component="span">
                                                {dateRange}: {timeRange}
                                            </Typography>
                                            {idx < dailySchedule.length - 1 && <br />}
                                        </Box>
                                    );
                                })}
                            </Box>
                        ) : payment.isMultiDay ? (
                            <>
                                {dailyStartHour !== undefined && dailyEndHour !== undefined ? (
                                    <>
                                        Ежедневно:{' '}
                                        {dailyStartHour.toString().padStart(2, '0')}:00 – {dailyEndHour.toString().padStart(2, '0')}:00
                                        {hasDayExtensions && (
                                            <Box component="span" sx={{ ml: 1, color: 'primary.main', fontWeight: 500 }}>
                                                (с продлениями)
                                            </Box>
                                        )}
                                    </>
                                ) : (
                                    <>
                                        Время:{' '}
                                        {payment.timeStart.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })} –{' '}
                                        {payment.timeEnd.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}
                                    </>
                                )}
                            </>
                        ) : (
                            <>
                                Время:{' '}
                                {payment.timeStart.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })} –{' '}
                                {payment.timeEnd.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}
                            </>
                        )}
                    </Typography>
                    <Typography variant="body2" fontWeight="bold" sx={{mt: 1}}>
                        Сумма: {payment.amount.toLocaleString('ru-RU')} ₽
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                        Платежей: {payment.payments?.length || 1}
                    </Typography>
                    {isCurrent && (() => {
                        const now = Date.now();
                        const start = payment.timeStart.getTime();
                        const end = payment.timeEnd.getTime();

                        if (now < start) return null;

                        const total = end - start;
                        const elapsed = Math.max(0, now - start);
                        const progress = Math.min(100, (elapsed / total) * 100);
                        const remaining = end - now;

                        if (remaining <= 0) return null;

                        return (
                            <Box sx={{ mt: 2 }}>
                                <LinearProgress variant="determinate" value={progress} sx={{ height: 8, borderRadius: 4 }} />
                                <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 0.5 }}>
                                    <Typography variant="caption" color="text.secondary">
                                        Осталось: {formatDuration(remaining)}
                                    </Typography>
                                    <Typography variant="caption" color="text.secondary">
                                        {progress.toFixed(0)}%
                                    </Typography>
                                </Box>
                            </Box>
                        );
                    })()}
                </CardContent>
                <CardActions sx={{px: 2, pb: 2, flexWrap: 'wrap', gap: 1}}>
                    {payment.payments && payment.payments.length > 0 ? (
                        <>
                            <Button
                                variant="outlined"
                                size="small"
                                onClick={handleReceiptMenuOpen}
                                disabled={payment.payments.every(p => !p.receiptId)}
                            >
                                Чеки ({payment.payments.length})
                            </Button>
                            <Menu
                                anchorEl={receiptAnchorEl}
                                open={Boolean(receiptAnchorEl)}
                                onClose={handleReceiptMenuClose}
                            >
                                {payment.payments.map((p, idx) => (
                                    <MenuItem
                                        key={p.paymentId}
                                        onClick={() => handleReceiptSelect(p.paymentId)}
                                        disabled={!p.receiptId}
                                    >
                                        Платёж {idx + 1} – {p.amount} ₽ ({new Date(p.createdAt).toLocaleDateString()})
                                    </MenuItem>
                                ))}
                            </Menu>
                        </>
                    ) : (
                        <Button variant="outlined" size="small" disabled>
                            Чек недоступен
                        </Button>
                    )}

                    {isCurrent && (
                        <Button
                            variant="outlined"
                            size="small"
                            onClick={handleGetQRCode}
                            disabled={loadingQR || !hasPaymentId}
                            startIcon={<QrCodeIcon/>}
                        >
                            {loadingQR ? '...' : 'QR-код'}
                        </Button>
                    )}

                    {isCurrent && onAdjust && hasPaymentId && (
                        <Button
                            variant="outlined"
                            color="secondary"
                            size="small"
                            onClick={onAdjust}
                            startIcon={<AccessTimeIcon />}
                        >
                            Изменить время
                        </Button>
                    )}

                    {!isCurrent && onRentAgain && (
                        <Button
                            variant="contained"
                            color="secondary"
                            size="small"
                            onClick={onRentAgain}
                            startIcon={<RepeatIcon/>}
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

            <ConfirmCancelDialog open={openConfirm} onClose={handleConfirmClose}/>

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