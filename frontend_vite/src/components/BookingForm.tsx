import React, {useState, useEffect, useMemo} from 'react';
import {
    Button,
    Typography,
    Stack,
    Alert,
    CircularProgress,
    FormControl,
    InputLabel,
    MenuItem,
    Select,
    Paper,
    Zoom,
    Fade,
    Box,
    Grid,
    IconButton,
    Tooltip,
    Chip
} from '@mui/material';
import {LocalizationProvider} from '@mui/x-date-pickers';
import {AdapterDateFns} from '@mui/x-date-pickers/AdapterDateFns';
import {ru} from 'date-fns/locale/ru';
import {format, addDays, isSameDay, isToday, isPast, startOfWeek, endOfWeek, eachDayOfInterval} from 'date-fns';
import {createRental, checkAvailability, getAvailableDates} from '../api/rental';
import EventAvailableIcon from '@mui/icons-material/EventAvailable';
import PaymentIcon from '@mui/icons-material/Payment';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import TodayIcon from '@mui/icons-material/Today';
import EventBusyIcon from '@mui/icons-material/EventBusy';

interface BookingFormProps {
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

const BookingForm: React.FC<BookingFormProps> = ({coworkingId, price}) => {
    const [selectedDate, setSelectedDate] = useState<Date | null>(null);
    const [startHour, setStartHour] = useState<number | null>(null);
    const [endHour, setEndHour] = useState<number | null>(null);
    const [hours, setHours] = useState<string | null>(null);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [loadingDates, setLoadingDates] = useState(false);
    const [timeSlots, setTimeSlots] = useState<TimeSlot[]>([]);
    const [workHours, setWorkHours] = useState<{ open: number; close: number }>({open: 0, close: 24});
    const [availableDates, setAvailableDates] = useState<AvailableDate[]>([]);
    const [calendarStart, setCalendarStart] = useState<Date>(startOfWeek(new Date(), {weekStartsOn: 1}));

    const MAX_DAYS_AHEAD = 30;
    const MIN_DAYS_BACK = 7;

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

                if (selectedDate) {
                    const dateStr = selectedDate.toISOString().split('T')[0];
                    const dateInfo = dates.find(d => d.date === dateStr);
                    if (dateInfo) {
                        setTimeSlots(dateInfo.availableSlots);
                        if (dates.length > 0 && dates[0].availableSlots.length > 0) {
                            const allStartHours = dates
                                .filter(d => d.availableSlots.length > 0)
                                .flatMap(d => d.availableSlots.map(s => s.startHour));
                            const allEndHours = dates
                                .filter(d => d.availableSlots.length > 0)
                                .flatMap(d => d.availableSlots.map(s => s.endHour));

                            if (allStartHours.length > 0 && allEndHours.length > 0) {
                                const workHoursFromDates = getWorkHoursFromAvailableDates(dates);
                                setWorkHours(workHoursFromDates);
                            }
                        }
                    } else {
                        setTimeSlots([]);
                    }
                }
            } catch (err) {
                console.error('Ошибка загрузки доступных дат:', err);
            } finally {
                setLoadingDates(false);
            }
        };

        loadAvailableDates();
    }, [coworkingId, calendarStart, selectedDate, maxAllowedDate]);

    const getHoursWord = (hoursCount: number): string => {
        if (hoursCount === 1) return 'час';
        if (hoursCount > 1 && hoursCount < 5) return 'часа';
        return 'часов';
    };

    useEffect(() => {
        if (startHour !== null && endHour !== null) {
            const timeGap = endHour - startHour;
            setHours(getHoursWord(timeGap));
        } else {
            setHours(null);
        }
    }, [startHour, endHour]);

    const generateHourOptions = (min: number, max: number) => {
        return Array.from({length: max - min}, (_, i) => min + i)
            .filter(hour => {
                return timeSlots.some(slot =>
                    hour >= slot.startHour &&
                    hour < slot.endHour
                );
            })
            .map(hour => (
                <MenuItem key={hour} value={hour}>
                    {hour}:00
                </MenuItem>
            ));
    };

    const getValidEndHours = () => {
        if (!startHour || !selectedDate) return [];

        const relevantSlots = timeSlots.filter(
            slot => slot.startHour <= startHour && slot.endHour > startHour
        );

        if (relevantSlots.length === 0) return [];

        const maxHour = Math.min(
            workHours.close,
            ...relevantSlots.map(slot => slot.endHour)
        );

        return Array.from(
            {length: maxHour - startHour},
            (_, i) => startHour + i + 1
        ).filter(endHour => {
            return timeSlots.some(slot =>
                slot.startHour <= startHour && slot.endHour >= endHour
            );
        });
    };

    const calculateTotal = () => {
        if (!startHour || !endHour) return 0;
        return (endHour - startHour) * price;
    };

    const handlePayment = async () => {
        if (!selectedDate || !startHour || !endHour) {
            setError('Пожалуйста, заполните все поля');
            return;
        }

        setError('');
        setLoading(true);

        try {
            const startTime = new Date(selectedDate);
            startTime.setHours(startHour, 0, 0, 0);

            const endTime = new Date(selectedDate);
            endTime.setHours(endHour, 0, 0, 0);

            const payload = {
                dateOfRent: selectedDate,
                timeStart: startTime,
                timeEnd: endTime
            };

            const {confirmationUrl} = await createRental(coworkingId, payload);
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
        } finally {
            setLoading(false);
        }
    };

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
        setCalendarStart(startOfWeek(today, {weekStartsOn: 1}));
        setSelectedDate(today);
    };

    // Форматируем временные слоты для отображения в tooltip
    const formatTimeSlots = (slots: TimeSlot[]): string => {
        if (!slots || slots.length === 0) return 'Нет временных промежутков';

        return slots
            .map(slot => `${slot.startHour}:00-${slot.endHour}:00`)
            .join(', ');
    };

    // Сокращенный формат для отображения в ячейке
    const formatShortTimeSlots = (slots: TimeSlot[]): string => {
        if (!slots || slots.length === 0) return '';

        // Если есть хотя бы один слот, покажем первый
        const firstSlot = slots[0];
        let result = `${firstSlot.startHour}:00-${firstSlot.endHour}:00`;

        // Если слотов больше 1, добавим "+N"
        if (slots.length > 1) {
            result = `${firstSlot.startHour}:00...+${slots.length}`;
        }

        return result;
    };

    // Генерируем массив дат на 2 недели
    const generateCalendarDates = () => {
        const start = new Date(calendarStart);
        start.setHours(0, 0, 0, 0);

        const end = new Date(start);
        end.setDate(end.getDate() + 13); // 2 недели

        return eachDayOfInterval({start, end});
    };

    const dates = generateCalendarDates();
    // Разбиваем на 2 строки по 7 дней
    const firstWeekDates = dates.slice(0, 7);
    const secondWeekDates = dates.slice(7, 14);

    const getDateInfo = (date: Date): AvailableDate | undefined => {
        const dateStr = date.toISOString().split('T')[0];
        return availableDates.find(d => d.date === dateStr);
    };

    const isDateAvailable = (date: Date): boolean => {
        if (date < minAllowedDate) return false;
        if (date > maxAllowedDate) return false;
        const info = getDateInfo(date);
        return info ? info.hasSlots : false;
    };

    const handleDateSelect = (date: Date) => {
        if (date < minAllowedDate) {
            setError(`Нельзя выбрать дату раньше ${format(minAllowedDate, 'd MMMM yyyy', { locale: ru })}`);
            return;
        }
        if (date > maxAllowedDate) {
            setError(`Нельзя выбрать дату более чем через ${MAX_DAYS_AHEAD} дней`);
            return;
        }
        if (!isPast(date) && isDateAvailable(date)) {
            setSelectedDate(date);
            setStartHour(null);
            setEndHour(null);

            const dateStr = date.toISOString().split('T')[0];
            const dateInfo = availableDates.find(d => d.date === dateStr);
            if (dateInfo) {
                setTimeSlots(dateInfo.availableSlots);
            } else {
                setTimeSlots([]);
            }
        }
    };

    const renderCalendarDay = (date: Date, index: number) => {
        const info = getDateInfo(date);
        const available = info?.hasSlots || false;
        const past = isPast(date);
        const selected = selectedDate && isSameDay(date, selectedDate);
        const today = isToday(date);
        const disabled = !available || past;
        const slots = info?.availableSlots || [];
        const dayNumber = format(date, 'd');
        const dayOfWeek = format(date, 'EEEEEE', {locale: ru}); // 2 буквы для дня недели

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
                            width: 56, // Фиксированная ширина
                            height: 72, // Фиксированная высота
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            borderRadius: 1,
                            border: '1px solid',
                            borderColor: selected
                                ? 'primary.main'
                                : available && !past
                                    ? 'success.light'
                                    : 'grey.300',
                            bgcolor: selected
                                ? 'primary.main'
                                : available && !past
                                    ? 'success.50'
                                    : 'grey.50',
                            position: 'relative',
                            cursor: disabled ? 'default' : 'pointer',
                            opacity: disabled ? 0.6 : 1,
                            transition: 'all 0.2s ease',
                            '&:hover': !disabled
                                ? {
                                    bgcolor: selected ? 'primary.dark' : 'success.100',
                                    transform: 'translateY(-2px)',
                                    boxShadow: 2,
                                }
                                : {},
                            overflow: 'hidden',
                        }}
                        onClick={() => !disabled && handleDateSelect(date)}
                    >
                        {/* День недели (2 буквы) */}
                        <Typography
                            variant="caption"
                            sx={{
                                fontSize: '0.7rem',
                                color: selected
                                    ? 'white'
                                    : available && !past
                                        ? 'success.dark'
                                        : 'text.disabled',
                                mb: 0.5,
                            }}
                        >
                            {dayOfWeek}
                        </Typography>

                        {/* Номер дня */}
                        <Typography
                            variant="body1"
                            sx={{
                                fontWeight: 600,
                                fontSize: '1rem',
                                color: selected
                                    ? 'white'
                                    : available && !past
                                        ? 'success.main'
                                        : 'text.disabled',
                            }}
                        >
                            {dayNumber}
                        </Typography>

                        {/* Точка для сегодняшнего дня */}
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

                        {/* Информация о слотах */}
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
                                        color: selected ? 'white' : 'success.main',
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

                        {/* Иконка для занятых дней */}
                        {!available && !past && (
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
                            <EventAvailableIcon/>
                            Аренда коворкинга
                        </Typography>

                        {/* Календарь доступных дат */}
                        <Fade in={true} timeout={1000}>
                            <Paper
                                sx={{
                                    p: 2,
                                    borderRadius: 2,
                                    backgroundColor: 'background.paper',
                                    position: 'relative',
                                    minHeight: 320, // Фиксированная высота для всего календаря
                                }}
                            >
                                {/* Заголовок и кнопки навигации */}
                                <Box sx={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    mb: 2
                                }}>
                                    <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                                        Выберите дату
                                    </Typography>
                                    <Box sx={{ display: 'flex', gap: 1 }}>
                                        <IconButton
                                            onClick={handlePrevWeek}
                                            size="small"
                                            disabled={loadingDates || calendarStart <= minAllowedDate}
                                        >
                                            <ChevronLeftIcon/>
                                        </IconButton>
                                        <IconButton onClick={handleToday} size="small" color="primary">
                                            <TodayIcon/>
                                        </IconButton>
                                        <IconButton onClick={handleNextWeek} size="small" disabled={loadingDates}>
                                            <ChevronRightIcon/>
                                        </IconButton>
                                    </Box>
                                </Box>

                                {/* Контейнер календаря с фиксированной высотой */}
                                <Box sx={{
                                    position: 'relative',
                                    minHeight: 250, // Фиксированная высота для сетки календаря
                                    transition: 'all 0.3s ease',
                                }}>
                                    {/* Индикатор загрузки */}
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

                                    {/* Контент календаря */}
                                    <Box sx={{
                                        opacity: loadingDates ? 0.5 : 1,
                                        transition: 'opacity 0.3s ease',
                                    }}>
                                        {/* Первая неделя */}
                                        <Grid container spacing={1} sx={{ mb: 1.5 }}>
                                            {firstWeekDates.map((date, index) => renderCalendarDay(date, index))}
                                        </Grid>

                                        {/* Вторая неделя */}
                                        <Grid container spacing={1} sx={{ mb: 1.5 }}>
                                            {secondWeekDates.map((date, index) => renderCalendarDay(date, index))}
                                        </Grid>

                                        {/* Легенда (только когда не загружается) */}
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
                                                <Box sx={{display: 'flex', alignItems: 'center', gap: 1}}>
                                                    <Box sx={{
                                                        width: 12,
                                                        height: 12,
                                                        borderRadius: 1,
                                                        bgcolor: 'success.50',
                                                        border: 1,
                                                        borderColor: 'success.light'
                                                    }}/>
                                                    <Typography variant="caption" color="text.secondary">
                                                        Доступно
                                                    </Typography>
                                                </Box>
                                                <Box sx={{display: 'flex', alignItems: 'center', gap: 1}}>
                                                    <Box sx={{
                                                        width: 12,
                                                        height: 12,
                                                        borderRadius: 1,
                                                        bgcolor: 'grey.50',
                                                        border: 1,
                                                        borderColor: 'grey.300'
                                                    }}/>
                                                    <Typography variant="caption" color="text.secondary">
                                                        Занято
                                                    </Typography>
                                                </Box>
                                                <Box sx={{display: 'flex', alignItems: 'center', gap: 1}}>
                                                    <Box sx={{
                                                        width: 8,
                                                        height: 8,
                                                        borderRadius: '50%',
                                                        bgcolor: 'primary.main'
                                                    }}/>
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

                        {/* Информация о выбранной дате */}
                        {selectedDate && (
                            <Fade in={!!selectedDate} timeout={1200}>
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
                                                sx={{fontWeight: 600, color: 'primary.main', mb: 0.5}}>
                                        Вы выбрали:
                                    </Typography>
                                    <Typography variant="body1" sx={{mb: 1}}>
                                        {format(selectedDate, 'EEEE, d MMMM yyyy', {locale: ru})}
                                    </Typography>
                                    {getDateInfo(selectedDate) && (
                                        <Box>
                                            <Typography variant="caption" color="text.secondary"
                                                        sx={{display: 'block', mb: 0.5}}>
                                                Доступные временные слоты:
                                            </Typography>
                                            <Box sx={{display: 'flex', flexWrap: 'wrap', gap: 0.5}}>
                                                {getDateInfo(selectedDate)?.availableSlots.map((slot, idx) => (
                                                    <Chip
                                                        key={idx}
                                                        label={`${slot.startHour}:00 - ${slot.endHour}:00`}
                                                        size="small"
                                                        color="success"
                                                        variant="outlined"
                                                        sx={{height: 24, fontSize: '0.75rem'}}
                                                    />
                                                ))}
                                            </Box>
                                        </Box>
                                    )}
                                </Paper>
                            </Fade>
                        )}

                        {/* Выбор времени (только если есть доступные слоты) */}
                        {selectedDate && timeSlots.length > 0 && (
                            <Fade in={!!selectedDate && timeSlots.length > 0} timeout={1400}>
                                <Box>
                                    <Typography variant="subtitle2"
                                                sx={{mb: 2, fontWeight: 600, color: 'text.primary'}}>
                                        Выберите время аренды:
                                    </Typography>
                                    <Box sx={{display: 'flex', flexWrap: 'wrap', gap: 2}}>
                                        <Box sx={{flex: '1 1 300px', minWidth: '250px'}}>
                                            <FormControl fullWidth>
                                                <InputLabel>Начало аренды</InputLabel>
                                                <Select
                                                    value={startHour ?? ''}
                                                    onChange={(e) => {
                                                        setStartHour(Number(e.target.value));
                                                        setEndHour(null);
                                                    }}
                                                    label="Начало аренды"
                                                    sx={{borderRadius: 2}}
                                                >
                                                    {generateHourOptions(workHours.open, workHours.close)}
                                                </Select>
                                            </FormControl>
                                        </Box>

                                        <Box sx={{flex: '1 1 300px', minWidth: '250px'}}>
                                            <FormControl fullWidth>
                                                <InputLabel>Конец аренды</InputLabel>
                                                <Select
                                                    value={endHour ?? ''}
                                                    onChange={(e) => setEndHour(Number(e.target.value))}
                                                    label="Конец аренды"
                                                    disabled={!startHour}
                                                    sx={{borderRadius: 2}}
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

                        {/* Сообщение если нет слотов на выбранную дату */}
                        {selectedDate && timeSlots.length === 0 && (
                            <Fade in={!!selectedDate && timeSlots.length === 0} timeout={1400}>
                                <Alert severity="warning" sx={{borderRadius: 2}}>
                                    На выбранную дату нет доступных временных слотов. Пожалуйста, выберите другую дату.
                                </Alert>
                            </Fade>
                        )}

                        {/* Итоговая сумма */}
                        {startHour && endHour && (
                            <Fade in={!!startHour && !!endHour} timeout={1600}>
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
                                        <PaymentIcon/>
                                        Итого: {calculateTotal().toFixed(2)} ₽
                                    </Typography>
                                    <Typography variant="body2" color="text.secondary" sx={{mt: 1}}>
                                        {startHour && endHour && `С ${startHour}:00 до ${endHour}:00 (${endHour - startHour} ${hours})`}
                                    </Typography>
                                </Paper>
                            </Fade>
                        )}

                        {error && (
                            <Fade in={!!error}>
                                <Alert
                                    severity="error"
                                    sx={{borderRadius: 2}}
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
                                disabled={!startHour || !endHour || loading || !selectedDate || timeSlots.length === 0}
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
                                startIcon={loading ? <CircularProgress size={20} color="inherit"/> : <PaymentIcon/>}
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

export default BookingForm;