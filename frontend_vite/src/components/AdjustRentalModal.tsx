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
    Tab,
    Tabs,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import { extendRental, expandBackwardRental, checkAvailability } from '../api/rental';

interface TabPanelProps {
    children?: React.ReactNode;
    index: number;
    value: number;
}

function TabPanel(props: TabPanelProps) {
    const { children, value, index, ...other } = props;
    return (
        <div
            role="tabpanel"
            hidden={value !== index}
            id={`adjust-tabpanel-${index}`}
            aria-labelledby={`adjust-tab-${index}`}
            {...other}
        >
            {value === index && <Box sx={{ pt: 3 }}>{children}</Box>}
        </div>
    );
}

interface Props {
    open: boolean;
    onClose: () => void;
    rental: {
        rentalId: number;
        paymentId: string;
        coworkingName: string;
        coworkingId: number;
        timeStart: Date;
        timeEnd: Date;
        pricePerHour: number;
    };
    onSuccess: () => void;
}

export const AdjustRentalModal: React.FC<Props> = ({
                                                       open,
                                                       onClose,
                                                       rental,
                                                       onSuccess,
                                                   }) => {
    const [tabValue, setTabValue] = useState(0); // 0 - продлить, 1 - начать раньше
    const [loading, setLoading] = useState(false);
    const [loadingSlots, setLoadingSlots] = useState(false);
    const [error, setError] = useState('');
    const [availableHours, setAvailableHours] = useState<number[]>([]);
    const [selectedHour, setSelectedHour] = useState<number | null>(null);
    const [workHours, setWorkHours] = useState({ open: 0, close: 24 });

    const canExpandBackward = new Date(rental.timeStart) > new Date();

    useEffect(() => {
        if (!open) return;

        setSelectedHour(null);
        setError('');
        setAvailableHours([]);

        const fetchAvailability = async () => {
            setLoadingSlots(true);
            try {
                let start: Date, end: Date;
                if (tabValue === 1 && !canExpandBackward) return;
                if (tabValue === 0) {
                    start = new Date(rental.timeEnd);
                    end = new Date(rental.timeEnd);
                    end.setHours(23, 59, 59, 999);
                } else {
                    start = new Date(rental.timeStart);
                    start.setHours(0, 0, 0, 0);
                    end = new Date(rental.timeStart);
                }

                const availability = await checkAvailability(
                    rental.coworkingId,
                    start,
                    end,
                    rental.rentalId,
                );

                setWorkHours(availability.workHours);

                const mergeSlots = (slots: Array<{ startHour: number; endHour: number }>) => {
                    if (slots.length === 0) return [];
                    const sorted = [...slots].sort((a, b) => a.startHour - b.startHour);
                    const merged: { start: number; end: number }[] = [];
                    let current = { start: sorted[0].startHour, end: sorted[0].endHour };
                    for (let i = 1; i < sorted.length; i++) {
                        if (sorted[i].startHour <= current.end) {
                            current.end = Math.max(current.end, sorted[i].endHour);
                        } else {
                            merged.push(current);
                            current = { start: sorted[i].startHour, end: sorted[i].endHour };
                        }
                    }
                    merged.push(current);
                    return merged;
                };

                const mergedSlots = mergeSlots(availability.availableSlots);
                const currentHour = tabValue === 0
                    ? new Date(rental.timeEnd).getHours()
                    : new Date(rental.timeStart).getHours();

                let possibleHours: number[] = [];

                if (tabValue === 0) {
                    const containing = mergedSlots.find(slot => slot.start <= currentHour && slot.end > currentHour);
                    if (containing) {
                        for (let h = currentHour + 1; h <= containing.end; h++) {
                            possibleHours.push(h);
                        }
                    }
                } else {
                    const containing = mergedSlots.find(slot => slot.start < currentHour && slot.end >= currentHour);
                    if (containing) {
                        for (let h = containing.start; h < currentHour; h++) {
                            possibleHours.push(h);
                        }
                    }
                }

                setAvailableHours(possibleHours);
            } catch (err: any) {
                setError('Не удалось загрузить доступное время');
                console.error(err);
            } finally {
                setLoadingSlots(false);
            }
        };

        fetchAvailability();
    }, [open, tabValue, rental]);

    const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
        setTabValue(newValue);
    };

    useEffect(() => {
        if (tabValue === 1 && !canExpandBackward) {
            setTabValue(0);
        }
    }, [tabValue, canExpandBackward]);

    const handleAdjust = async () => {
        if (!selectedHour) return;
        setLoading(true);
        setError('');
        try {
            let newTime: Date;
            if (tabValue === 1 && !canExpandBackward) {
                setError('Нельзя расширить уже начавшуюся аренду');
                return;
            }
            if (tabValue === 0) {
                // Продление вперёд (увеличить time_end)
                newTime = new Date(rental.timeEnd);
                newTime.setHours(selectedHour, 0, 0, 0);
                const { confirmationUrl } = await extendRental(rental.paymentId, newTime);
                window.location.href = confirmationUrl;
            } else {
                // Расширение назад (уменьшить time_start)
                newTime = new Date(rental.timeStart);
                newTime.setHours(selectedHour, 0, 0, 0);
                const { confirmationUrl } = await expandBackwardRental(rental.paymentId, newTime);
                window.location.href = confirmationUrl;
            }
            onSuccess();
            onClose();
        } catch (err: any) {
            setError(err.response?.data?.message || 'Ошибка при изменении аренды');
        } finally {
            setLoading(false);
        }
    };

    const additionalHours = selectedHour
        ? tabValue === 0
            ? selectedHour - new Date(rental.timeEnd).getHours()
            : new Date(rental.timeStart).getHours() - selectedHour
        : 0;
    const additionalAmount = additionalHours * rental.pricePerHour;
    const isForward = tabValue === 0;

    return (
        <Dialog
            open={open}
            onClose={onClose}
            maxWidth="sm"
            fullWidth
            TransitionComponent={Zoom}
            disableRestoreFocus
            PaperProps={{ sx: { borderRadius: 3, boxShadow: '0 20px 60px rgba(0,0,0,0.2)' } }}
        >
            <DialogTitle sx={{ backgroundColor: 'primary.main', color: 'white', py: 2 }}>
                <Box display="flex" alignItems="center" gap={2}>
                    <AccessTimeIcon sx={{ fontSize: 28 }} />
                    <Typography variant="h5" fontWeight={600}>
                        Изменить время аренды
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
                <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
                    <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
                        <Tabs value={tabValue} onChange={handleTabChange} centered>
                            <Tab label="Продлить" />
                            {canExpandBackward && <Tab label="Начать раньше" />}
                        </Tabs>
                    </Box>
                </Box>

                {/* Вкладка Продлить */}
                <TabPanel value={tabValue} index={0}>
                    <Typography variant="body1" gutterBottom>
                        <strong>Коворкинг:</strong> {rental.coworkingName}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" gutterBottom>
                        Текущее окончание:{' '}
                        {new Date(rental.timeEnd).toLocaleTimeString('ru-RU', {
                            hour: '2-digit',
                            minute: '2-digit',
                        })}
                    </Typography>
                </TabPanel>

                {/* Вкладка Начать раньше */}
                <TabPanel value={tabValue} index={1}>
                    <Typography variant="body1" gutterBottom>
                        <strong>Коворкинг:</strong> {rental.coworkingName}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" gutterBottom>
                        Текущее начало:{' '}
                        {new Date(rental.timeStart).toLocaleTimeString('ru-RU', {
                            hour: '2-digit',
                            minute: '2-digit',
                        })}
                    </Typography>
                </TabPanel>

                {/* Общая часть – выбор часа */}
                <Box sx={{ mt: 2 }}>
                    {loadingSlots ? (
                        <Box display="flex" justifyContent="center" py={3}>
                            <CircularProgress size={32} />
                        </Box>
                    ) : availableHours.length > 0 ? (
                        <>
                            <Typography variant="subtitle2" color="primary" fontWeight="bold" sx={{ mb: 1 }}>
                                {isForward ? 'Доступные часы для продления:' : 'Доступные часы для более раннего начала:'}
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
                            <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                                {isForward
                                    ? `Коворкинг работает до ${workHours.close}:00`
                                    : `Коворкинг открывается с ${workHours.open}:00`}
                            </Typography>
                        </>
                    ) : (
                        <Alert severity="info">
                            {isForward
                                ? 'Нет доступных часов для продления'
                                : 'Нет доступных часов для более раннего начала'}
                        </Alert>
                    )}
                </Box>

                {selectedHour && (
                    <Paper sx={{ p: 2, bgcolor: 'grey.50', borderRadius: 2, mt: 2 }}>
                        <Typography variant="h6" color="primary" fontWeight="bold">
                            Доплата: {additionalAmount.toFixed(2)} ₽
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                            {additionalHours} ч × {rental.pricePerHour} ₽/ч
                        </Typography>
                    </Paper>
                )}

                {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}

                <Box display="flex" justifyContent="space-between" mt={3}>
                    <Button onClick={onClose} variant="outlined" sx={{ borderRadius: 2 }}>
                        Отмена
                    </Button>
                    <Button
                        onClick={handleAdjust}
                        variant="contained"
                        disabled={!selectedHour || additionalHours <= 0 || loading || loadingSlots}
                        sx={{ borderRadius: 2 }}
                    >
                        {loading ? <CircularProgress size={24} /> : 'Перейти к оплате'}
                    </Button>
                </Box>
            </DialogContent>
        </Dialog>
    );
};