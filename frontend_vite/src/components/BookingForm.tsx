import React, { useState, useEffect } from 'react';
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
    Box
} from '@mui/material';
import { LocalizationProvider, DatePicker } from '@mui/x-date-pickers';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { ru } from 'date-fns/locale/ru';
import { createRental, checkAvailability } from '../api/rental';
import EventAvailableIcon from '@mui/icons-material/EventAvailable';
import PaymentIcon from '@mui/icons-material/Payment';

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

const BookingForm: React.FC<BookingFormProps> = ({ coworkingId, price }) => {
    const [selectedDate, setSelectedDate] = useState<Date | null>(null);
    const [startHour, setStartHour] = useState<number | null>(null);
    const [endHour, setEndHour] = useState<number | null>(null);
    const [hours, setHours] = useState<string | null>(null);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [timeSlots, setTimeSlots] = useState<TimeSlot[]>([]);
    const [workHours, setWorkHours] = useState<{ open: number; close: number }>({ open: 0, close: 24 });

    useEffect(() => {
        const loadAvailability = async () => {
            if (!selectedDate) {
                setTimeSlots([]);
                return;
            }

            try {
                const start = new Date(selectedDate);
                start.setHours(0, 0, 0, 0);

                const end = new Date(selectedDate);
                end.setHours(23, 59, 59, 999);

                const response = await checkAvailability(coworkingId, start, end);

                setTimeSlots(response.availableSlots);
                setWorkHours({
                    open: response.workHours.open,
                    close: response.workHours.close
                });
                setError('');

            } catch (err) {
                setError('Ошибка загрузки расписания');
                setTimeSlots([]);
            }
        };
        loadAvailability();
    }, [selectedDate, coworkingId]);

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
        return Array.from({ length: max - min }, (_, i) => min + i)
            .filter(hour =>
                timeSlots.some(slot =>
                    hour >= slot.startHour &&
                    hour < slot.endHour
                )
            )
            .map(hour => (
                <MenuItem key={hour} value={hour}>
                    {hour}:00
                </MenuItem>
            ));
    };

    const getValidEndHours = () => {
        if (!startHour) return [];

        const relevantSlots = timeSlots.filter(
            slot => slot.startHour <= startHour && slot.endHour > startHour
        );

        if (relevantSlots.length === 0) return [];

        const maxHour = Math.min(
            workHours.close,
            ...relevantSlots.map(slot => slot.endHour)
        );

        return Array.from(
            { length: maxHour - startHour },
            (_, i) => startHour + i + 1
        );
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

            const { confirmationUrl } = await createRental(coworkingId, payload);
            window.location.href = confirmationUrl;

        } catch (err: any) {
            console.error('Ошибка создания аренды:', err);

            if (err.response?.data) {
                const errorData = err.response.data;

                if (errorData.message) {
                    setError(errorData.message);
                }
                else if (errorData.error) {
                    setError(errorData.error);
                }
                else if (Array.isArray(errorData)) {
                    setError(errorData.join(', '));
                }
                else if (typeof errorData === 'string') {
                    setError(errorData);
                }
                else {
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
                            <EventAvailableIcon />
                            Аренда коворкинга
                        </Typography>

                        <Fade in={true} timeout={1000}>
                            <DatePicker
                                label="Выберите дату"
                                value={selectedDate}
                                onChange={setSelectedDate}
                                minDate={new Date()}
                                format="dd.MM.yyyy"
                                sx={{ width: '100%' }}
                                slotProps={{
                                    textField: {
                                        sx: {
                                            '& .MuiOutlinedInput-root': {
                                                borderRadius: 2,
                                            }
                                        }
                                    }
                                }}
                            />
                        </Fade>

                        {selectedDate && (
                            <Fade in={true} timeout={1200}>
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
                                                {generateHourOptions(workHours.open, workHours.close)}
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
                            </Fade>
                        )}

                        <Fade in={!!startHour && !!endHour} timeout={1400}>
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
                                    {startHour && endHour && `С ${startHour}:00 до ${endHour}:00 (${endHour - startHour} ${hours})`}
                                </Typography>
                            </Paper>
                        </Fade>

                        {error && (
                            <Fade in={!!error}>
                                <Alert
                                    severity="error"
                                    sx={{ borderRadius: 2 }}
                                >
                                    {error}
                                </Alert>
                            </Fade>
                        )}

                        <Fade in={true} timeout={1600}>
                            <Button
                                variant="contained"
                                size="large"
                                onClick={handlePayment}
                                disabled={!startHour || !endHour || loading}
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
                                startIcon={loading ? <CircularProgress size={20} /> : <PaymentIcon />}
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