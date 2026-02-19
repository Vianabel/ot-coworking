import React, { useState, useEffect, useMemo } from 'react';
import {
    Button,
    Typography,
    Stack,
    Alert,
    CircularProgress,
    Paper,
    Zoom,
    Fade,
    Box,
    Grid,
    IconButton,
    Tooltip,
    Chip,
    ToggleButton,
    ToggleButtonGroup,
    FormControl,
    InputLabel,
    Select,
    MenuItem,
} from '@mui/material';
import { LocalizationProvider } from '@mui/x-date-pickers';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { ru } from 'date-fns/locale/ru';
import { format, isSameDay, isToday, startOfWeek, eachDayOfInterval, startOfDay, addDays } from 'date-fns';
import { createMultiDayRental, checkAvailabilityForDateRange, getAvailableDates } from '../api/rental';
import EventAvailableIcon from '@mui/icons-material/EventAvailable';
import PaymentIcon from '@mui/icons-material/Payment';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import TodayIcon from '@mui/icons-material/Today';
import EventBusyIcon from '@mui/icons-material/EventBusy';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';

interface MultiDayBookingFormProps {
    coworkingId: number;
    price: number;
    openingTime: Date;
    closingTime: Date;
}

interface TimeSlot {
    startHour: number;
    endHour: number;
}

interface AvailableDate {
    date: string;
    hasSlots: boolean;
    availableSlots: TimeSlot[];
    isToday: boolean;
}

const MultiDayBookingForm: React.FC<MultiDayBookingFormProps> = ({ coworkingId, price }) => {
    const [startDate, setStartDate] = useState<Date | null>(null);
    const [endDate, setEndDate] = useState<Date | null>(null);
    const [startHour, setStartHour] = useState<number | null>(null);
    const [endHour, setEndHour] = useState<number | null>(null);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [loadingDates, setLoadingDates] = useState(false);
    const [workHours, setWorkHours] = useState<{ open: number; close: number }>({ open: 0, close: 24 });
    const [availableDates, setAvailableDates] = useState<AvailableDate[]>([]);
    const [calendarStart, setCalendarStart] = useState<Date>(startOfWeek(new Date(), { weekStartsOn: 1 }));
    const [isCheckingAvailability, setIsCheckingAvailability] = useState(false);

    const MAX_DAYS_AHEAD = 30;
    const MIN_DAYS_BACK = 7;
    const MAX_RENTAL_DAYS = 14;

    const maxAllowedDate = useMemo(() => {
        const date = new Date();
        date.setDate(date.getDate() + MAX_DAYS_AHEAD);
        date.setHours(0, 0, 0, 0);
        return date;
    }, []);

    const minAllowedDate = useMemo(() => {
        const date = new Date();
        date.setDate(date.getDate() - MIN_DAYS_BACK);
        date.setHours(0, 0, 0, 0);
        return date;
    }, []);

    const getWorkHoursFromAvailableDates = (dates: AvailableDate[]): { open: number; close: number } => {
        if (dates.length === 0) return { open: 0, close: 24 };

        const allSlots = dates.flatMap(d => d.availableSlots);
        if (allSlots.length === 0) return { open: 0, close: 24 };

        const allStartHours = allSlots.map(s => s.startHour);
        const allEndHours = allSlots.map(s => s.endHour);

        return {
            open: Math.min(...allStartHours),
            close: Math.max(...allEndHours)
        };
    };

    useEffect(() => {
        const loadAvailableDates = async () => {
            setLoadingDates(true);
            try {
                const start = new Date(calendarStart);
                start.setHours(0, 0, 0, 0);

                const end = new Date(start);
                end.setDate(end.getDate() + 30);
                if (end > maxAllowedDate) {
                    end.setTime(maxAllowedDate.getTime());
                }

                const dates: AvailableDate[] = await getAvailableDates(coworkingId, start, end);
                setAvailableDates(dates);

                if (dates.length > 0 && dates[0].availableSlots.length > 0) {
                    const workHoursFromDates = getWorkHoursFromAvailableDates(dates);
                    setWorkHours(workHoursFromDates);
                }
            } catch (err) {
                console.error('Ошибка загрузки доступных дат:', err);
            } finally {
                setLoadingDates(false);
            }
        };

        loadAvailableDates();
    }, [coworkingId, calendarStart, maxAllowedDate]);

    const handlePrevWeek = () => {
        const newDate = new Date(calendarStart);
        newDate.setDate(newDate.getDate() - 7);
        if (newDate < minAllowedDate) {
            return;
        }
        setCalendarStart(startOfWeek(newDate, { weekStartsOn: 1 }));
    };

    const handleNextWeek = () => {
        const newStart = new Date(calendarStart);
        newStart.setDate(newStart.getDate() + 7);
        if (newStart > maxAllowedDate) {
            return;
        }
        setCalendarStart(startOfWeek(newStart, { weekStartsOn: 1 }));
    };

    const handleToday = () => {
        const today = new Date();
        setCalendarStart(startOfWeek(today, { weekStartsOn: 1 }));
    };

    const generateCalendarDates = () => {
        const start = new Date(calendarStart);
        start.setHours(0, 0, 0, 0);

        const end = new Date(start);
        end.setDate(end.getDate() + 13);

        return eachDayOfInterval({ start, end });
    };

    const dates = generateCalendarDates();
    const firstWeekDates = dates.slice(0, 7);
    const secondWeekDates = dates.slice(7, 14);

    const getDateInfo = (date: Date): AvailableDate | undefined => {
        const dateStr = date.toISOString().split('T')[0];
        return availableDates.find(d => d.date === dateStr);
    };

    const isDateAvailable = (date: Date): boolean => {
        const today = startOfDay(new Date());
        const checkDate = startOfDay(date);
        
        if (checkDate < today) return false;
        if (date < minAllowedDate) return false;
        if (date > maxAllowedDate) return false;
        const info = getDateInfo(date);
        return info ? info.hasSlots : false;
    };

    const isYesterdayOrPast = (date: Date): boolean => {
        const today = startOfDay(new Date());
        const checkDate = startOfDay(date);
        return checkDate < today;
    };

    const isInSelectedRange = (date: Date): boolean => {
        if (!startDate || !endDate) return false;
        const checkDate = startOfDay(date);
        const start = startOfDay(startDate);
        const end = startOfDay(endDate);
        return checkDate >= start && checkDate <= end;
    };

    const isStartDate = (date: Date): boolean => {
        return startDate ? isSameDay(date, startDate) : false;
    };

    const isEndDate = (date: Date): boolean => {
        return endDate ? isSameDay(date, endDate) : false;
    };

    const handleDateSelect = (date: Date) => {
        if (isYesterdayOrPast(date)) {
            return;
        }
        if (date < minAllowedDate) {
            setError(`Нельзя выбрать дату раньше ${format(minAllowedDate, 'd MMMM yyyy', { locale: ru })}`);
            return;
        }
        if (date > maxAllowedDate) {
            setError(`Нельзя выбрать дату более чем через ${MAX_DAYS_AHEAD} дней`);
            return;
        }
        if (!isDateAvailable(date)) {
            setError('Выбранная дата недоступна');
            return;
        }

        setError('');

        if (!startDate || (startDate && endDate)) {
            setStartDate(date);
            setEndDate(null);
            setStartHour(null);
            setEndHour(null);
        } else {
            if (date < startDate) {
                setStartDate(date);
                setEndDate(startDate);
            } else {
                setEndDate(date);
            }
        }
    };

    const generateHourOptions = (slots: TimeSlot[]) => {
        const hours = slots.flatMap(slot =>
            Array.from({ length: slot.endHour - slot.startHour }, (_, i) => slot.startHour + i)
        );
        
        return hours.map(hour => (
            <MenuItem key={hour} value={hour}>
                {hour}:00
            </MenuItem>
        ));
    };

    const getValidEndHours = () => {
        if (!startHour || commonTimeSlots.length === 0) return [];

        const relevantSlots = commonTimeSlots.filter(
            slot => slot.startHour <= startHour && slot.endHour > startHour
        );

        if (relevantSlots.length === 0) return [];

        const maxHour = Math.min(
            ...relevantSlots.map(slot => slot.endHour)
        );

        return Array.from(
            { length: maxHour - startHour },
            (_, i) => startHour + i + 1
        ).filter(endHour => {
            return commonTimeSlots.some(slot =>
                slot.startHour <= startHour && slot.endHour >= endHour
            );
        });
    };

    const calculateTotal = () => {
        if (!startDate || !endDate || !startHour || !endHour) return 0;

        const days = Math.ceil((startOfDay(endDate).getTime() - startOfDay(startDate).getTime()) / (1000 * 60 * 60 * 24)) + 1;
        const hoursPerDay = endHour - startHour;
        const totalHours = days * hoursPerDay;

        return totalHours * price;
    };

    const getDaysCount = () => {
        if (!startDate || !endDate) return 0;
        return Math.ceil((startOfDay(endDate).getTime() - startOfDay(startDate).getTime()) / (1000 * 60 * 60 * 24)) + 1;
    };

    const handlePayment = async () => {
        if (!startDate || !endDate || !startHour || !endHour) {
            setError('Пожалуйста, заполните все поля');
            return;
        }

        setError('');
        setLoading(true);
        setIsCheckingAvailability(true);

        try {
            const dateRange = eachDayOfInterval({
                start: startOfDay(startDate),
                end: startOfDay(endDate),
            });

            // Проверяем доступность перед оплатой
            const result = await checkAvailabilityForDateRange(
                coworkingId,
                dateRange,
                startHour,
                endHour,
            );

            if (!result.available) {
                setError(`Выбранное время недоступно для дат: ${result.conflictingDates.join(', ')}`);
                setLoading(false);
                setIsCheckingAvailability(false);
                return;
            }

            const { confirmationUrl } = await createMultiDayRental(coworkingId, {
                dates: dateRange,
                timeStart: startHour,
                timeEnd: endHour,
            });

            window.location.href = confirmationUrl;
        } catch (err: any) {
            console.error('Ошибка создания аренды:', err);

            if (err.response?.data) {
                const errorData = err.response.data;
                if (errorData.message) {
                    setError(errorData.message);
                } else if (errorData.error) {
                    setError(errorData.error);
                } else if (Array.isArray(errorData)) {
                    setError(errorData.join(', '));
                } else if (typeof errorData === 'string') {
                    setError(errorData);
                } else {
                    setError('Ошибка создания аренды');
                }
            } else if (err.message) {
                setError(err.message);
            } else {
                setError('Ошибка создания аренды');
            }
            setLoading(false);
            setIsCheckingAvailability(false);
        }
    };

    const formatShortTimeSlots = (slots: TimeSlot[]): string => {
        if (!slots || slots.length === 0) return '';

        const firstSlot = slots[0];
        let result = `${firstSlot.startHour}:00-${firstSlot.endHour}:00`;

        if (slots.length > 1) {
            result = `${firstSlot.startHour}:00...+${slots.length}`;
        }

        return result;
    };

    const renderCalendarDay = (date: Date, index: number) => {
        const info = getDateInfo(date);
        const available = info?.hasSlots || false;
        const past = isYesterdayOrPast(date);
        const today = isToday(date);
        const selected = isInSelectedRange(date);
        const isStart = isStartDate(date);
        const isEnd = isEndDate(date);
        const disabled = !available || past;
        const slots = info?.availableSlots || [];
        const dayNumber = format(date, 'd');
        const dayOfWeek = format(date, 'EEEEEE', { locale: ru });

        let borderColor = 'grey.300';
        let bgColor = 'grey.50';
        let textColor = 'text.disabled';

        if (selected) {
            borderColor = 'primary.main';
            bgColor = 'primary.100';
            textColor = 'primary.main';
        } else if (available) {
            borderColor = 'success.light';
            bgColor = 'success.50';
            textColor = 'success.main';
        }

        if (isStart || isEnd) {
            borderColor = 'primary.main';
            bgColor = 'primary.main';
            textColor = 'white';
        }

        return (
            <div key={index} style={{ display: 'flex', justifyContent: 'center', flex: 1 }}>
                <Tooltip
                    title={
                        <Box sx={{ p: 0.5 }}>
                            <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>
                                {format(date, 'd MMMM', { locale: ru })}
                            </Typography>
                            {slots.length > 0 ? (
                                <Box>
                                    <Typography
                                        variant="caption"
                                        sx={{ display: 'block', fontWeight: 600, mb: 0.5 }}
                                    >
                                        Доступные временные промежутки:
                                    </Typography>
                                    {slots.map((slot, idx) => (
                                        <Typography
                                            key={idx}
                                            variant="caption"
                                            sx={{
                                                display: 'block',
                                                mb: 0.5,
                                                color: '#fff',
                                            }}
                                        >
                                            • {slot.startHour}:00 - {slot.endHour}:00
                                        </Typography>
                                    ))}
                                </Box>
                            ) : (
                                <Typography variant="caption" color="text.secondary">
                                    Нет временных промежутков
                                </Typography>
                            )}
                        </Box>
                    }
                    arrow
                    placement="top"
                >
                    <Box
                        sx={{
                            width: 56,
                            height: 72,
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            borderRadius: 1,
                            border: '1px solid',
                            borderColor: borderColor,
                            bgcolor: bgColor,
                            position: 'relative',
                            cursor: disabled ? 'default' : 'pointer',
                            opacity: disabled ? 0.6 : 1,
                            transition: 'all 0.2s ease',
                            '&:hover': !disabled
                                ? {
                                    bgcolor: selected ? 'primary.200' : 'success.100',
                                    transform: 'translateY(-2px)',
                                    boxShadow: 2,
                                }
                                : {},
                            overflow: 'hidden',
                        }}
                        onClick={() => !disabled && handleDateSelect(date)}
                    >
                        <Typography
                            variant="caption"
                            sx={{
                                fontSize: '0.7rem',
                                color: textColor,
                                mb: 0.5,
                            }}
                        >
                            {dayOfWeek}
                        </Typography>

                        <Typography
                            variant="body1"
                            sx={{
                                fontWeight: 600,
                                fontSize: '1rem',
                                color: textColor,
                            }}
                        >
                            {dayNumber}
                        </Typography>

                        {today && !selected && (
                            <Box
                                sx={{
                                    position: 'absolute',
                                    top: 4,
                                    right: 4,
                                    width: 6,
                                    height: 6,
                                    borderRadius: '50%',
                                    bgcolor: 'primary.main',
                                }}
                            />
                        )}

                        {slots.length > 0 && (
                            <Box
                                sx={{
                                    mt: 0.5,
                                    width: '100%',
                                    px: 0.5,
                                    textAlign: 'center',
                                }}
                            >
                                <Typography
                                    variant="caption"
                                    sx={{
                                        fontSize: '0.65rem',
                                        lineHeight: 1.1,
                                        color: selected || isStart || isEnd ? 'white' : 'success.main',
                                        display: 'block',
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis',
                                        whiteSpace: 'nowrap',
                                    }}
                                >
                                    {formatShortTimeSlots(slots)}
                                </Typography>
                            </Box>
                        )}

                        {!available && (
                            <EventBusyIcon
                                sx={{
                                    position: 'absolute',
                                    bottom: 4,
                                    fontSize: '0.75rem',
                                    color: 'text.disabled',
                                }}
                            />
                        )}
                    </Box>
                </Tooltip>
            </div>
        );
    };

    const getCommonTimeSlots = (): TimeSlot[] => {
        if (!startDate || !endDate) return [];

        const dateRange = eachDayOfInterval({
            start: startOfDay(startDate),
            end: startOfDay(endDate),
        });

        if (dateRange.length === 0) return [];

        const allSlots = dateRange.map(date => {
            const info = getDateInfo(date);
            return info?.availableSlots || [];
        });

        if (allSlots.length === 0) return [];

        // Собираем все часы (0-23) и проверяем, какие доступны в КАЖДЫЙ день
        const allHours = Array.from({ length: 24 }, (_, i) => i);
        
        const commonHours = allHours.filter(hour => {
            // Проверяем, доступен ли этот час в каждый день
            return allSlots.every(daySlots => {
                return daySlots.some(slot => 
                    slot.startHour <= hour && slot.endHour > hour
                );
            });
        });

        if (commonHours.length === 0) return [];

        // Группируем последовательные часы в слоты
        const resultSlots: TimeSlot[] = [];
        let currentStart = commonHours[0];
        let currentEnd = commonHours[0] + 1;

        for (let i = 1; i < commonHours.length; i++) {
            if (commonHours[i] === currentEnd) {
                // Продолжаем текущий слот
                currentEnd = commonHours[i] + 1;
            } else {
                // Завершаем текущий слот и начинаем новый
                resultSlots.push({ startHour: currentStart, endHour: currentEnd });
                currentStart = commonHours[i];
                currentEnd = commonHours[i] + 1;
            }
        }
        // Добавляем последний слот
        resultSlots.push({ startHour: currentStart, endHour: currentEnd });

        return resultSlots;
    };

    const commonTimeSlots = useMemo(() => getCommonTimeSlots(), [startDate, endDate, availableDates]);

    return (
        <Zoom in={true} timeout={800}>
            <Paper
                sx={{
                    p: 4,
                    borderRadius: 3,
                    boxShadow: '0 8px 32px rgba(0,0,0,0.12)',
                    background: 'linear-gradient(135deg, #f8f9fa 0%, #ffffff 100%)',
                    border: '1px solid',
                    borderColor: 'divider'
                }}
            >
                <LocalizationProvider dateAdapter={AdapterDateFns} adapterLocale={ru}>
                    <Stack spacing={3}>
                        <Typography
                            variant="h5"
                            sx={{
                                fontWeight: 700,
                                color: 'primary.main',
                                display: 'flex',
                                alignItems: 'center',
                                gap: 1
                            }}
                        >
                            <CalendarMonthIcon />
                            Аренда на несколько дней
                        </Typography>

                        <Fade in={true} timeout={1000}>
                            <Paper
                                sx={{
                                    p: 2,
                                    borderRadius: 2,
                                    backgroundColor: 'background.paper',
                                    position: 'relative',
                                    minHeight: 320,
                                }}
                            >
                                <Box sx={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    mb: 2
                                }}>
                                    <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                                        Выберите диапазон дат
                                    </Typography>
                                    <Box sx={{ display: 'flex', gap: 1 }}>
                                        <IconButton
                                            onClick={handlePrevWeek}
                                            size="small"
                                            disabled={loadingDates || calendarStart <= minAllowedDate}
                                        >
                                            <ChevronLeftIcon />
                                        </IconButton>
                                        <IconButton onClick={handleToday} size="small" color="primary">
                                            <TodayIcon />
                                        </IconButton>
                                        <IconButton onClick={handleNextWeek} size="small" disabled={loadingDates}>
                                            <ChevronRightIcon />
                                        </IconButton>
                                    </Box>
                                </Box>

                                <Box sx={{
                                    position: 'relative',
                                    minHeight: 250,
                                    transition: 'all 0.3s ease',
                                }}>
                                    {loadingDates && (
                                        <Box
                                            sx={{
                                                position: 'absolute',
                                                top: 0,
                                                left: 0,
                                                right: 0,
                                                bottom: 0,
                                                display: 'flex',
                                                justifyContent: 'center',
                                                alignItems: 'center',
                                                backgroundColor: 'rgba(255, 255, 255, 0.8)',
                                                zIndex: 1,
                                                borderRadius: 1,
                                            }}
                                        >
                                            <CircularProgress size={32} />
                                        </Box>
                                    )}

                                    <Box sx={{
                                        opacity: loadingDates ? 0.5 : 1,
                                        transition: 'opacity 0.3s ease',
                                    }}>
                                        <Grid container spacing={1} sx={{ mb: 1.5 }}>
                                            {firstWeekDates.map((date, index) => renderCalendarDay(date, index))}
                                        </Grid>

                                        <Grid container spacing={1} sx={{ mb: 1.5 }}>
                                            {secondWeekDates.map((date, index) => renderCalendarDay(date, index))}
                                        </Grid>

                                        {!loadingDates && (
                                            <Box sx={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                mt: 2,
                                                pt: 2,
                                                borderTop: 1,
                                                borderColor: 'divider',
                                                gap: 2,
                                                flexWrap: 'wrap'
                                            }}>
                                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                                    <Box sx={{
                                                        width: 12,
                                                        height: 12,
                                                        borderRadius: 1,
                                                        bgcolor: 'success.50',
                                                        border: 1,
                                                        borderColor: 'success.light'
                                                    }} />
                                                    <Typography variant="caption" color="text.secondary">
                                                        Доступно
                                                    </Typography>
                                                </Box>
                                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                                    <Box sx={{
                                                        width: 12,
                                                        height: 12,
                                                        borderRadius: 1,
                                                        bgcolor: 'grey.50',
                                                        border: 1,
                                                        borderColor: 'grey.300'
                                                    }} />
                                                    <Typography variant="caption" color="text.secondary">
                                                        Занято
                                                    </Typography>
                                                </Box>
                                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                                    <Box sx={{
                                                        width: 12,
                                                        height: 12,
                                                        borderRadius: 1,
                                                        bgcolor: 'primary.100',
                                                        border: 2,
                                                        borderColor: 'primary.main'
                                                    }} />
                                                    <Typography variant="caption" color="text.secondary">
                                                        Выбрано
                                                    </Typography>
                                                </Box>
                                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                                    <Box sx={{
                                                        width: 8,
                                                        height: 8,
                                                        borderRadius: '50%',
                                                        bgcolor: 'primary.main'
                                                    }} />
                                                    <Typography variant="caption" color="text.secondary">
                                                        Сегодня
                                                    </Typography>
                                                </Box>
                                            </Box>
                                        )}
                                    </Box>
                                </Box>
                            </Paper>
                        </Fade>

                        {startDate && (
                            <Fade in={!!startDate} timeout={1200}>
                                <Paper
                                    sx={{
                                        p: 2,
                                        borderRadius: 2,
                                        backgroundColor: 'primary.50',
                                        border: '1px solid',
                                        borderColor: 'primary.100'
                                    }}
                                >
                                    <Typography variant="subtitle2"
                                        sx={{ fontWeight: 600, color: 'primary.main', mb: 0.5 }}>
                                        Вы выбрали:
                                    </Typography>
                                    <Typography variant="body1" sx={{ mb: 1 }}>
                                        с {format(startDate, 'd MMMM yyyy', { locale: ru })}
                                        {endDate && ` по ${format(endDate, 'd MMMM yyyy', { locale: ru })}`}
                                        {getDaysCount() > 0 && ` (${getDaysCount()} дн.)`}
                                    </Typography>
                                </Paper>
                            </Fade>
                        )}

                        {/* Выбор времени (только если есть доступные слоты) */}
                        {startDate && endDate && commonTimeSlots.length > 0 && (
                            <Fade in={!!startDate && !!endDate} timeout={1400}>
                                <Box>
                                    <Typography variant="subtitle2"
                                        sx={{ mb: 2, fontWeight: 600, color: 'text.primary' }}>
                                        Выберите время аренды (единое для всех дней):
                                    </Typography>
                                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
                                        <Box sx={{ flex: '1 1 300px', minWidth: '250px' }}>
                                            <FormControl fullWidth>
                                                <InputLabel>Начало аренды</InputLabel>
                                                <Select
                                                    value={startHour ?? ''}
                                                    onChange={(e) => {
                                                        setStartHour(Number(e.target.value));
                                                        setEndHour(null);
                                                    }}
                                                    label="Начало аренды"
                                                    sx={{ borderRadius: 2 }}
                                                >
                                                    {generateHourOptions(commonTimeSlots)}
                                                </Select>
                                            </FormControl>
                                        </Box>

                                        <Box sx={{ flex: '1 1 300px', minWidth: '250px' }}>
                                            <FormControl fullWidth>
                                                <InputLabel>Конец аренды</InputLabel>
                                                <Select
                                                    value={endHour ?? ''}
                                                    onChange={(e) => setEndHour(Number(e.target.value))}
                                                    label="Конец аренды"
                                                    disabled={!startHour}
                                                    sx={{ borderRadius: 2 }}
                                                >
                                                    {getValidEndHours().map(hour => (
                                                        <MenuItem key={hour} value={hour}>
                                                            {hour}:00
                                                        </MenuItem>
                                                    ))}
                                                </Select>
                                            </FormControl>
                                        </Box>
                                    </Box>
                                </Box>
                            </Fade>
                        )}

                        {startDate && endDate && startHour && endHour && (
                            <Fade in={true} timeout={1600}>
                                <Paper
                                    sx={{
                                        p: 3,
                                        backgroundColor: 'primary.50',
                                        borderRadius: 2,
                                        border: '2px solid',
                                        borderColor: 'primary.main'
                                    }}
                                >
                                    <Typography
                                        variant="h6"
                                        sx={{
                                            fontWeight: 700,
                                            color: 'primary.main',
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: 1
                                        }}
                                    >
                                        <PaymentIcon />
                                        Итого: {calculateTotal().toFixed(2)} ₽
                                    </Typography>
                                    <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                                        {getDaysCount()} дн. × {endHour - startHour} ч/день = {getDaysCount() * (endHour - startHour)} часов
                                    </Typography>
                                </Paper>
                            </Fade>
                        )}

                        {error && (
                            <Fade in={!!error}>
                                <Alert
                                    severity="error"
                                    sx={{ borderRadius: 2 }}
                                    onClose={() => setError('')}
                                >
                                    {error}
                                </Alert>
                            </Fade>
                        )}

                        <Fade in={true} timeout={1800}>
                            <Button
                                variant="contained"
                                size="large"
                                onClick={handlePayment}
                                disabled={!startDate || !endDate || !startHour || !endHour || loading || isCheckingAvailability}
                                fullWidth
                                sx={{
                                    borderRadius: 2,
                                    py: 1.5,
                                    fontSize: '1.1rem',
                                    fontWeight: 600,
                                    textTransform: 'none',
                                    boxShadow: 3,
                                    '&:hover': {
                                        boxShadow: 6,
                                        transform: 'translateY(-2px)',
                                        transition: 'all 0.3s ease'
                                    }
                                }}
                                startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <PaymentIcon />}
                            >
                                {loading ? 'Обработка...' : 'Перейти к оплате'}
                            </Button>
                        </Fade>
                    </Stack>
                </LocalizationProvider>
            </Paper>
        </Zoom>
    );
};

export default MultiDayBookingForm;
