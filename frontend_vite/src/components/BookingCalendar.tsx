import React, { useState, useEffect } from 'react';
import {
    Paper,
    Typography,
    Box,
    Grid,
    Button,
    IconButton,
    CircularProgress,
} from '@mui/material';
import { format, addDays, subDays, startOfWeek, endOfWeek, eachDayOfInterval, isSameDay } from 'date-fns';
import { ru } from 'date-fns/locale';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import TodayIcon from '@mui/icons-material/Today';
import EventAvailableIcon from '@mui/icons-material/EventAvailable';
import EventBusyIcon from '@mui/icons-material/EventBusy';
import { getAvailableDates } from '../api/rental';

interface BookingCalendarProps {
    coworkingId: number;
    onDateSelect: (date: Date) => void;
    selectedDate: Date | null;
}

const BookingCalendar: React.FC<BookingCalendarProps> = ({
                                                             coworkingId,
                                                             onDateSelect,
                                                             selectedDate
                                                         }) => {
    const [currentWeek, setCurrentWeek] = useState<Date>(new Date());
    const [availableDates, setAvailableDates] = useState<{[key: string]: boolean}>({});
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        const loadAvailableDates = async () => {
            setLoading(true);
            try {
                const start = startOfWeek(currentWeek, { weekStartsOn: 1 });
                const end = endOfWeek(addDays(currentWeek, 13), { weekStartsOn: 1 }); // 2 недели

                const dates = await getAvailableDates(coworkingId, start, end);

                const availabilityMap: {[key: string]: boolean} = {};
                dates.forEach((dateInfo: any) => {
                    availabilityMap[dateInfo.date] = dateInfo.hasSlots;
                });

                setAvailableDates(availabilityMap);
            } catch (err) {
                console.error('Ошибка загрузки доступных дат', err);
            } finally {
                setLoading(false);
            }
        };

        loadAvailableDates();
    }, [coworkingId, currentWeek]);

    const weekStart = startOfWeek(currentWeek, { weekStartsOn: 1 });
    const weekEnd = endOfWeek(currentWeek, { weekStartsOn: 1 });
    const days = eachDayOfInterval({ start: weekStart, end: weekEnd });

    const weekDays = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

    const handlePrevWeek = () => {
        setCurrentWeek(subDays(currentWeek, 7));
    };

    const handleNextWeek = () => {
        setCurrentWeek(addDays(currentWeek, 7));
    };

    const handleToday = () => {
        setCurrentWeek(new Date());
    };

    const formatDateKey = (date: Date): string => {
        return date.toISOString().split('T')[0];
    };

    const isDateAvailable = (date: Date): boolean => {
        const dateKey = formatDateKey(date);
        return availableDates[dateKey] || false;
    };

    const isDateInPast = (date: Date): boolean => {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        return date < today;
    };

    return (
        <Paper
            sx={{
                p: 3,
                borderRadius: 3,
                boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
                mb: 3,
            }}
        >
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
                <Typography variant="h6" sx={{ fontWeight: 600 }}>
                    Доступные даты для бронирования
                </Typography>
                <Box sx={{ display: 'flex', gap: 1 }}>
                    <IconButton onClick={handlePrevWeek} size="small">
                        <ChevronLeftIcon />
                    </IconButton>
                    <IconButton onClick={handleToday} size="small" color="primary">
                        <TodayIcon />
                    </IconButton>
                    <IconButton onClick={handleNextWeek} size="small">
                        <ChevronRightIcon />
                    </IconButton>
                </Box>
            </Box>

            <Box sx={{ mb: 2 }}>
                <Typography variant="body2" color="text.secondary">
                    {format(weekStart, 'd MMMM', { locale: ru })} - {format(weekEnd, 'd MMMM yyyy', { locale: ru })}
                </Typography>
            </Box>

            {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
                    <CircularProgress />
                </Box>
            ) : (
                <>
                    <Grid container spacing={1} sx={{ mb: 2 }}>
                        {weekDays.map((day) => (
                            <div key={day} style={{ flex: 1 }}>
                                <Box sx={{ textAlign: 'center', py: 1 }}>
                                    <Typography variant="body2" color="text.secondary">
                                        {day}
                                    </Typography>
                                </Box>
                            </div>
                        ))}
                    </Grid>

                    <Grid container spacing={1}>
                        {days.map((date) => {
                            const available = isDateAvailable(date);
                            const past = isDateInPast(date);
                            const selected = selectedDate && isSameDay(date, selectedDate);
                            const disabled = !available || past;

                            return (
                                <div key={date.toString()} style={{ flex: 1 }}>
                                    <Button
                                        fullWidth
                                        variant={selected ? "contained" : "outlined"}
                                        disabled={disabled}
                                        onClick={() => onDateSelect(date)}
                                        sx={{
                                            height: 60,
                                            flexDirection: 'column',
                                            borderRadius: 2,
                                            borderColor: available ? 'success.light' : 'grey.300',
                                            bgcolor: selected
                                                ? 'primary.main'
                                                : available
                                                    ? 'success.50'
                                                    : 'grey.50',
                                            '&:hover:not(:disabled)': {
                                                bgcolor: selected
                                                    ? 'primary.dark'
                                                    : available
                                                        ? 'success.100'
                                                        : 'grey.100',
                                            },
                                            position: 'relative',
                                            overflow: 'hidden',
                                        }}
                                    >
                                        <Typography
                                            variant="body1"
                                            sx={{
                                                fontWeight: 600,
                                                color: selected
                                                    ? 'white'
                                                    : available
                                                        ? 'success.main'
                                                        : 'text.disabled'
                                            }}
                                        >
                                            {format(date, 'd')}
                                        </Typography>
                                        <Box
                                            sx={{
                                                position: 'absolute',
                                                top: 4,
                                                right: 4,
                                                fontSize: '0.75rem',
                                            }}
                                        >
                                            {available ? (
                                                <EventAvailableIcon fontSize="small" color="success" />
                                            ) : (
                                                <EventBusyIcon fontSize="small" color="disabled" />
                                            )}
                                        </Box>
                                        {past && (
                                            <Box
                                                sx={{
                                                    position: 'absolute',
                                                    top: 0,
                                                    left: 0,
                                                    right: 0,
                                                    bottom: 0,
                                                    bgcolor: 'rgba(0,0,0,0.1)',
                                                }}
                                            />
                                        )}
                                    </Button>
                                </div>
                            );
                        })}
                    </Grid>

                    <Box sx={{
                        display: 'flex',
                        alignItems: 'center',
                        mt: 3,
                        pt: 2,
                        borderTop: 1,
                        borderColor: 'divider',
                        gap: 2
                    }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Box sx={{ width: 16, height: 16, borderRadius: 1, bgcolor: 'success.50', border: 1, borderColor: 'success.light' }} />
                            <Typography variant="body2" color="text.secondary">
                                Доступно
                            </Typography>
                        </Box>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Box sx={{ width: 16, height: 16, borderRadius: 1, bgcolor: 'grey.50', border: 1, borderColor: 'grey.300' }} />
                            <Typography variant="body2" color="text.secondary">
                                Занято
                            </Typography>
                        </Box>
                    </Box>
                </>
            )}
        </Paper>
    );
};

export default BookingCalendar;