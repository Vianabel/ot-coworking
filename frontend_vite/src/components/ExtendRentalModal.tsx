import React, { useState, useEffect } from 'react';
import {
    Dialog,
    DialogTitle,
    DialogContent,
    Box,
    Typography,
    IconButton,
    Button,
    CircularProgress,
    Alert,
    Zoom,
    Paper,
    ToggleButton,
    ToggleButtonGroup,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import { extendRental, checkAvailability } from '../api/rental';

interface Props {
    open: boolean;
    onClose: () => void;
    rental: {
        rentalId: number;
        paymentId: string;
        coworkingName: string;
        coworkingId: number;
        timeEnd: Date;
        pricePerHour: number;
    };
    onSuccess: () => void;
}

export const ExtendRentalModal: React.FC<Props> = ({
                                                       open,
                                                       onClose,
                                                       rental,
                                                       onSuccess,
                                                   }) => {
    const [loading, setLoading] = useState(false);
    const [loadingSlots, setLoadingSlots] = useState(false);
    const [error, setError] = useState('');
    const [availableHours, setAvailableHours] = useState<number[]>([]);
    const [selectedHour, setSelectedHour] = useState<number | null>(null);
    const [workClose, setWorkClose] = useState<number>(23);

    useEffect(() => {
        if (!open || !rental.coworkingId || !rental.timeEnd) return;

        const fetchAvailability = async () => {
            setLoadingSlots(true);
            setError('');
            try {
                const currentEnd = new Date(rental.timeEnd);
                const endOfDay = new Date(currentEnd);
                endOfDay.setHours(23, 59, 59, 999);

                const availability = await checkAvailability(
                    rental.coworkingId,
                    currentEnd,
                    endOfDay,
                    rental.rentalId,
                );

                setWorkClose(availability.workHours.close);

                const currentHour = currentEnd.getHours();
                const possibleHours: number[] = [];

                availability.availableSlots.forEach((slot: { startHour: number; endHour: number }) => {
                    for (let h = slot.startHour + 1; h <= slot.endHour; h++) {
                        if (h > currentHour) {
                            possibleHours.push(h);
                        }
                    }
                });

                setAvailableHours(Array.from(new Set(possibleHours)).sort((a, b) => a - b));
            } catch (err: any) {
                setError('Не удалось загрузить доступное время');
                console.error(err);
            } finally {
                setLoadingSlots(false);
            }
        };

        fetchAvailability();
    }, [open, rental.coworkingId, rental.timeEnd, rental.rentalId]);

    const handleExtend = async () => {
        if (!selectedHour) return;
        setLoading(true);
        setError('');
        try {
            const newEndTime = new Date(rental.timeEnd);
            newEndTime.setHours(selectedHour, 0, 0, 0);

            const { confirmationUrl } = await extendRental(rental.paymentId, newEndTime);
            window.open(confirmationUrl, '_blank');
            onSuccess();
            onClose();
        } catch (err: any) {
            setError(err.response?.data?.message || 'Ошибка при продлении аренды');
        } finally {
            setLoading(false);
        }
    };

    const additionalHours = selectedHour
        ? selectedHour - new Date(rental.timeEnd).getHours()
        : 0;
    const additionalAmount = additionalHours * rental.pricePerHour;

    return (
        <Dialog
            open={open}
            onClose={onClose}
            maxWidth="sm"
            fullWidth
            TransitionComponent={Zoom}
            PaperProps={{ sx: { borderRadius: 3, boxShadow: '0 20px 60px rgba(0,0,0,0.2)' } }}
        >
            <DialogTitle sx={{ backgroundColor: 'primary.main', color: 'white', py: 2 }}>
                <Box display="flex" alignItems="center" gap={2}>
                    <AccessTimeIcon sx={{ fontSize: 28 }} />
                    <Typography variant="h5" fontWeight={600}>
                        Продление аренды
                    </Typography>
                </Box>
                <IconButton
                    onClick={onClose}
                    sx={{ position: 'absolute', right: 16, top: 16, color: 'white' }}
                >
                    <CloseIcon />
                </IconButton>
            </DialogTitle>
            <DialogContent sx={{ p: 4 }}>
                <Box display="flex" flexDirection="column" gap={3}>
                    <Typography variant="body1">
                        <strong>Коворкинг:</strong> {rental.coworkingName}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                        Текущее время окончания:{' '}
                        {new Date(rental.timeEnd).toLocaleTimeString('ru-RU', {
                            hour: '2-digit',
                            minute: '2-digit',
                        })}
                    </Typography>

                    {loadingSlots ? (
                        <Box display="flex" justifyContent="center" py={3}>
                            <CircularProgress size={32} />
                        </Box>
                    ) : availableHours.length > 0 ? (
                        <>
                            <Typography variant="subtitle2" color="primary" fontWeight="bold">
                                Доступные часы для продления:
                            </Typography>
                            <ToggleButtonGroup
                                value={selectedHour}
                                exclusive
                                onChange={(_, value) => value !== null && setSelectedHour(value)}
                                sx={{ flexWrap: 'wrap', gap: 1 }}
                            >
                                {availableHours.map((hour) => (
                                    <ToggleButton
                                        key={hour}
                                        value={hour}
                                        sx={{ borderRadius: 2, px: 2, py: 1 }}
                                    >
                                        {hour.toString().padStart(2, '0')}:00
                                    </ToggleButton>
                                ))}
                            </ToggleButtonGroup>
                            <Typography variant="caption" color="text.secondary">
                                Коворкинг работает до {workClose}:00
                            </Typography>
                        </>
                    ) : (
                        <Alert severity="info">Нет доступных часов для продления</Alert>
                    )}

                    {selectedHour && (
                        <Paper sx={{ p: 2, bgcolor: 'grey.50', borderRadius: 2 }}>
                            <Typography variant="h6" color="primary" fontWeight="bold">
                                Доплата: {additionalAmount.toFixed(2)} ₽
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                                {additionalHours} ч × {rental.pricePerHour} ₽/ч
                            </Typography>
                        </Paper>
                    )}

                    {error && <Alert severity="error">{error}</Alert>}

                    <Box display="flex" justifyContent="space-between" mt={2}>
                        <Button onClick={onClose} variant="outlined" sx={{ borderRadius: 2 }}>
                            Отмена
                        </Button>
                        <Button
                            onClick={handleExtend}
                            variant="contained"
                            disabled={!selectedHour || additionalHours <= 0 || loading || loadingSlots}
                            sx={{ borderRadius: 2 }}
                        >
                            {loading ? <CircularProgress size={24} /> : 'Перейти к оплате'}
                        </Button>
                    </Box>
                </Box>
            </DialogContent>
        </Dialog>
    );
};