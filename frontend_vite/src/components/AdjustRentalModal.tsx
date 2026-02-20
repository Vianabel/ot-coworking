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
import { extendRental, expandBackwardRental, checkAvailability, extendRentalForDay, expandBackwardRentalForDay } from '../api/rental';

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
        isMultiDay?: boolean;
        payments?: Array<{
            paymentId: string;
            amount: number;
            createdAt: Date;
            receiptId?: string | null;
            metadata?: any;
        }>;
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
    const [selectedDate, setSelectedDate] = useState<Date | null>(null);
    const [rentalDays, setRentalDays] = useState<Array<{ date: Date; originalStart: number; originalEnd: number }>>([]);
    const [workHours, setWorkHours] = useState({ open: 0, close: 24 });

    const isMultiDay = rental.isMultiDay || false;
    const canExpandBackward = new Date(rental.timeStart) > new Date();

    // Вычисляем rentalDays один раз при монтировании или изменении rental
    useEffect(() => {
        if (!open || !isMultiDay) return;

        const days: Array<{ date: Date; originalStart: number; originalEnd: number }> = [];
        const startDate = new Date(rental.timeStart);
        const endDate = new Date(rental.timeEnd);
        const current = new Date(startDate);

        // Извлекаем ежедневное время из ВСЕХ платежей
        let dailyStart: number | undefined;
        let dailyEnd: number | undefined;
        let allDailyUpdates: any[] = [];

        if (rental.payments) {
            for (const p of rental.payments) {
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
                    if (metadata.dailyStartHour !== undefined && dailyStart === undefined) {
                        dailyStart = metadata.dailyStartHour;
                    }
                    if (metadata.dailyEndHour !== undefined && dailyEnd === undefined) {
                        dailyEnd = metadata.dailyEndHour;
                    }
                    if (Array.isArray(metadata.dailyUpdates)) {
                        allDailyUpdates = [...allDailyUpdates, ...metadata.dailyUpdates];
                    }
                }
            }
        }

        const finalDailyStart = dailyStart ?? 10;
        const finalDailyEnd = dailyEnd ?? 14;

        while (current <= endDate) {
            const dateStr = current.toISOString().split('T')[0];
            // Ищем обновление для этого дня (дата может быть в формате YYYY-MM-DD или ISO)
            const dayUpdate = allDailyUpdates.find((u: any) => {
                const updateDate = u.date?.split('T')[0];
                return updateDate === dateStr;
            });
            
            days.push({
                date: new Date(current),
                originalStart: dayUpdate?.newStart ?? finalDailyStart,
                originalEnd: dayUpdate?.newEnd ?? finalDailyEnd,
            });
            current.setDate(current.getDate() + 1);
        }

        setRentalDays(days);

        // Выбираем первый будущий день
        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const futureDay = days.find(d => {
            const dDate = new Date(d.date.getFullYear(), d.date.getMonth(), d.date.getDate());
            return dDate >= today;
        });

        if (futureDay) {
            setSelectedDate(futureDay.date);
        } else if (days.length > 0) {
            setSelectedDate(days[days.length - 1].date);
        }
    }, [open, isMultiDay, rental.timeStart, rental.timeEnd, rental.payments]);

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

                // Для мульти-дневной аренды используем выбранный день
                const targetDate = isMultiDay && selectedDate
                    ? selectedDate
                    : new Date(rental.timeStart);

                if (tabValue === 0) {
                    // Продление вперёд
                    if (isMultiDay) {
                        start = new Date(targetDate);
                        start.setUTCHours(rental.timeEnd.getUTCHours() + 3, 0, 0, 0);
                        end = new Date(targetDate);
                        end.setUTCHours(23, 59, 59, 999);
                    } else {
                        start = new Date(rental.timeEnd);
                        end = new Date(rental.timeEnd);
                        end.setHours(23, 59, 59, 999);
                    }
                } else {
                    // Расширение назад
                    if (isMultiDay) {
                        start = new Date(targetDate);
                        start.setHours(0, 0, 0, 0);
                        end = new Date(targetDate);
                        end.setUTCHours(rental.timeStart.getUTCHours() + 3, 0, 0, 0);
                    } else {
                        start = new Date(rental.timeStart);
                        start.setHours(0, 0, 0, 0);
                        end = new Date(rental.timeStart);
                    }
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
                    let currentSlot = { start: sorted[0].startHour, end: sorted[0].endHour };
                    for (let i = 1; i < sorted.length; i++) {
                        if (sorted[i].startHour <= currentSlot.end) {
                            currentSlot.end = Math.max(currentSlot.end, sorted[i].endHour);
                        } else {
                            merged.push(currentSlot);
                            currentSlot = { start: sorted[i].startHour, end: sorted[i].endHour };
                        }
                    }
                    merged.push(currentSlot);
                    return merged;
                };

                const mergedSlots = mergeSlots(availability.availableSlots);

                // Определяем текущий час для выбранного дня
                // rentalDays уже содержит правильные времена с учётом всех продлений
                let currentHour: number;
                if (isMultiDay && selectedDate) {
                    const dayInfo = rentalDays.find(d =>
                        d.date.toISOString().split('T')[0] === selectedDate.toISOString().split('T')[0]
                    );

                    if (tabValue === 0) {
                        // Продление: используем текущее время окончания (с учётом продлений)
                        currentHour = dayInfo?.originalEnd ?? 14;
                    } else {
                        // Расширение назад: используем текущее время начала (с учётом расширений)
                        currentHour = dayInfo?.originalStart ?? 10;
                    }
                } else {
                    currentHour = tabValue === 0
                        ? new Date(rental.timeEnd).getHours()
                        : new Date(rental.timeStart).getHours();
                }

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
                // Игнорируем ошибки сети - не спамим консоль при перезапуске сервера
                if (err.code !== 'ERR_NETWORK' && err.message !== 'Network Error') {
                    setError('Не удалось загрузить доступное время');
                    console.error(err);
                }
            } finally {
                setLoadingSlots(false);
            }
        };

        fetchAvailability();
    }, [open, tabValue, rental, isMultiDay, selectedDate, rentalDays, canExpandBackward]);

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
            if (tabValue === 1 && !canExpandBackward) {
                setError('Нельзя расширить уже начавшуюся аренду');
                return;
            }

            // Для мульти-дневной аренды
            if (isMultiDay && selectedDate) {
                const newTime = new Date(selectedDate);
                if (tabValue === 0) {
                    // Продление вперёд
                    newTime.setUTCHours(selectedHour - 3, 0, 0, 0);
                    // Отправляем дату в формате YYYY-MM-DD
                    const dateStr = selectedDate.toISOString().split('T')[0];
                    const { confirmationUrl } = await extendRentalForDay(
                        rental.paymentId,
                        new Date(dateStr), // Передаём как UTC дату
                        newTime,
                    );
                    window.location.href = confirmationUrl;
                } else {
                    // Расширение назад
                    newTime.setUTCHours(selectedHour - 3, 0, 0, 0);
                    // Отправляем дату в формате YYYY-MM-DD
                    const dateStr = selectedDate.toISOString().split('T')[0];
                    const { confirmationUrl } = await expandBackwardRentalForDay(
                        rental.paymentId,
                        new Date(dateStr), // Передаём как UTC дату
                        newTime,
                    );
                    window.location.href = confirmationUrl;
                }
            } else {
                // Для обычной аренды
                let newTime: Date;
                if (tabValue === 0) {
                    // Продление вперёд
                    newTime = new Date(rental.timeEnd);
                    newTime.setHours(selectedHour, 0, 0, 0);
                    const { confirmationUrl } = await extendRental(rental.paymentId, newTime);
                    window.location.href = confirmationUrl;
                } else {
                    // Расширение назад
                    newTime = new Date(rental.timeStart);
                    newTime.setHours(selectedHour, 0, 0, 0);
                    const { confirmationUrl } = await expandBackwardRental(rental.paymentId, newTime);
                    window.location.href = confirmationUrl;
                }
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
        ? (() => {
            if (isMultiDay && selectedDate) {
                const dayInfo = rentalDays.find(d =>
                    d.date.toISOString().split('T')[0] === selectedDate.toISOString().split('T')[0]
                );
                if (tabValue === 0) {
                    // Продление: selectedHour - originalEnd
                    return selectedHour - (dayInfo?.originalEnd ?? 0);
                } else {
                    // Расширение назад: originalStart - selectedHour
                    return (dayInfo?.originalStart ?? 0) - selectedHour;
                }
            } else {
                // Обычная аренда
                return tabValue === 0
                    ? selectedHour - new Date(rental.timeEnd).getHours()
                    : new Date(rental.timeStart).getHours() - selectedHour;
            }
        })()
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
                    {isMultiDay ? (
                        <>
                            <Typography variant="body2" color="text.secondary" gutterBottom>
                                Период: {new Date(rental.timeStart).toLocaleDateString('ru-RU')} – {new Date(rental.timeEnd).toLocaleDateString('ru-RU')}
                            </Typography>
                            <Typography variant="body2" color="text.secondary" gutterBottom>
                                Ежедневно: {(rental.timeStart.getUTCHours() + 3).toString().padStart(2, '0')}:00 – {(rental.timeEnd.getUTCHours() + 3).toString().padStart(2, '0')}:00
                            </Typography>
                        </>
                    ) : (
                        <Typography variant="body2" color="text.secondary" gutterBottom>
                            Текущее окончание:{' '}
                            {new Date(rental.timeEnd).toLocaleTimeString('ru-RU', {
                                hour: '2-digit',
                                minute: '2-digit',
                            })}
                        </Typography>
                    )}
                </TabPanel>

                {/* Вкладка Начать раньше */}
                <TabPanel value={tabValue} index={1}>
                    <Typography variant="body1" gutterBottom>
                        <strong>Коворкинг:</strong> {rental.coworkingName}
                    </Typography>
                    {isMultiDay ? (
                        <>
                            <Typography variant="body2" color="text.secondary" gutterBottom>
                                Период: {new Date(rental.timeStart).toLocaleDateString('ru-RU')} – {new Date(rental.timeEnd).toLocaleDateString('ru-RU')}
                            </Typography>
                            <Typography variant="body2" color="text.secondary" gutterBottom>
                                Ежедневно: {(rental.timeStart.getUTCHours() + 3).toString().padStart(2, '0')}:00 – {(rental.timeEnd.getUTCHours() + 3).toString().padStart(2, '0')}:00
                            </Typography>
                        </>
                    ) : (
                        <Typography variant="body2" color="text.secondary" gutterBottom>
                            Текущее начало:{' '}
                            {new Date(rental.timeStart).toLocaleTimeString('ru-RU', {
                                hour: '2-digit',
                                minute: '2-digit',
                            })}
                        </Typography>
                    )}
                </TabPanel>

                {/* Выбор дня для мульти-аренды */}
                {isMultiDay && rentalDays.length > 0 && (
                    <Box sx={{ mt: 2 }}>
                        <Typography variant="subtitle2" color="primary" fontWeight="bold" sx={{ mb: 1 }}>
                            Выберите день:
                        </Typography>
                        <ToggleButtonGroup
                            value={selectedDate?.toISOString() || null}
                            exclusive
                            onChange={(_, value) => {
                                if (value) {
                                    setSelectedDate(new Date(value));
                                }
                            }}
                            sx={{ flexWrap: 'wrap', gap: 1 }}
                        >
                            {rentalDays.map((day) => {
                                const isPast = new Date(day.date).setHours(0, 0, 0, 0) < new Date().setHours(0, 0, 0, 0);
                                return (
                                    <ToggleButton
                                        key={day.date.toISOString()}
                                        value={day.date.toISOString()}
                                        disabled={isPast && tabValue === 1}
                                        sx={{ borderRadius: 2, px: 2, py: 1 }}
                                    >
                                        {day.date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' })}
                                    </ToggleButton>
                                );
                            })}
                        </ToggleButtonGroup>
                    </Box>
                )}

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