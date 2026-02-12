import React, { useState } from 'react';
import {
    Dialog,
    DialogTitle,
    DialogContent,
    Box,
    Typography,
    IconButton,
    Button,
    TextField,
    CircularProgress,
    Alert,
    Zoom,
    Paper,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import { DateTimePicker, LocalizationProvider } from '@mui/x-date-pickers';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { ru } from 'date-fns/locale/ru';
import { extendRental } from '../api/rental';

interface Props {
    open: boolean;
    onClose: () => void;
    rental: {
        rentalId: number;
        paymentId: string;
        coworkingName: string;
        timeEnd: Date;
        pricePerHour: number;
    };
    onSuccess: () => void;
}

export const ExtendRentalModal: React.FC<Props> = ({ open, onClose, rental, onSuccess }) => {
    const [newEndTime, setNewEndTime] = useState<Date | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleExtend = async () => {
        if (!newEndTime) return;
        setLoading(true);
        setError('');
        try {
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

    const additionalHours = newEndTime
        ? Math.max(0, (newEndTime.getTime() - rental.timeEnd.getTime()) / 3_600_000)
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
                        Текущее время окончания: {new Date(rental.timeEnd).toLocaleString('ru-RU')}
                    </Typography>

                    <LocalizationProvider dateAdapter={AdapterDateFns} adapterLocale={ru}>
                        <DateTimePicker
                            label="Новое время окончания"
                            value={newEndTime}
                            onChange={setNewEndTime}
                            minDateTime={rental.timeEnd}
                            slotProps={{
                                textField: {
                                    fullWidth: true,
                                    sx: { mt: 2 }
                                }
                            }}
                        />
                    </LocalizationProvider>

                    {newEndTime && (
                        <Paper sx={{ p: 2, bgcolor: 'grey.50', borderRadius: 2 }}>
                            <Typography variant="h6" color="primary" fontWeight="bold">
                                Доплата: {additionalAmount.toFixed(2)} ₽
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                                {additionalHours.toFixed(1)} часов × {rental.pricePerHour} ₽/час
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
                            disabled={!newEndTime || additionalHours <= 0 || loading}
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