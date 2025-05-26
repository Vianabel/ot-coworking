import React, { useState, useEffect } from 'react';
import {
    Button,
    Typography,
    Stack,
    Alert,
    CircularProgress,
    Grid,
    FormControl,
    InputLabel,
    MenuItem,
    Select
} from '@mui/material';
import { LocalizationProvider, DatePicker } from '@mui/x-date-pickers';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { ru } from 'date-fns/locale/ru';
import { createRental, checkAvailability } from '../api/rental';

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
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [timeSlots, setTimeSlots] = useState<TimeSlot[]>([]);
    const [workHours, setWorkHours] = useState<{ open: number; close: number }>({ open: 0, close: 24 });

    // Загрузка данных о доступных слотах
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

    // Генерация часов для Select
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

    // Валидация времени окончания
    const getValidEndHours = () => {
        if (!startHour) return [];

        // Найти все слоты, которые покрывают выбранный час начала
        const relevantSlots = timeSlots.filter(
            slot => slot.startHour <= startHour && slot.endHour > startHour
        );

        if (relevantSlots.length === 0) return [];

        // Максимально возможный час окончания
        const maxHour = Math.min(
            workHours.close,
            ...relevantSlots.map(slot => slot.endHour)
        );

        return Array.from(
            { length: maxHour - startHour },
            (_, i) => startHour + i + 1
        );
    };

    // Расчет стоимости
    const calculateTotal = () => {
        if (!startHour || !endHour) return 0;
        return (endHour - startHour) * price;
    };

    // Обработка оплаты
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
            setError(err.response?.data?.message || 'Ошибка создания бронирования');
        } finally {
            setLoading(false);
        }
    };

    return (
        <LocalizationProvider dateAdapter={AdapterDateFns} adapterLocale={ru}>
            <Stack spacing={3} sx={{ p: 3, border: '1px solid #ddd', borderRadius: 2 }}>
                <Typography variant="h6">Оплата аренды</Typography>

                <DatePicker
                    label="Выберите дату"
                    value={selectedDate}
                    onChange={setSelectedDate}
                    minDate={new Date()}
                    format="dd.MM.yyyy"
                    sx={{ width: '100%' }}
                />

                {selectedDate && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px' }}>
                        <div style={{ flex: '1 1 300px', minWidth: '250px' }}>
                            <FormControl fullWidth>
                                <InputLabel>Начало аренды</InputLabel>
                                <Select
                                    value={startHour ?? ''}
                                    onChange={(e) => {
                                        setStartHour(Number(e.target.value));
                                        setEndHour(null);
                                    }}
                                    label="Начало аренды"
                                >
                                    {generateHourOptions(workHours.open, workHours.close)}
                                </Select>
                            </FormControl>
                        </div>

                        <div style={{ flex: '1 1 300px', minWidth: '250px' }}>
                            <FormControl fullWidth>
                                <InputLabel>Конец аренды</InputLabel>
                                <Select
                                    value={endHour ?? ''}
                                    onChange={(e) => setEndHour(Number(e.target.value))}
                                    label="Конец аренды"
                                    disabled={!startHour}
                                >
                                    {getValidEndHours().map(hour => (
                                        <MenuItem key={hour} value={hour}>
                                            {hour}:00
                                        </MenuItem>
                                    ))}
                                </Select>
                            </FormControl>
                        </div>
                    </div>
                )}

                <Typography variant="h6">
                    Итого: {calculateTotal().toFixed(2)} ₽
                </Typography>

                {error && <Alert severity="error">{error}</Alert>}

                <Button
                    variant="contained"
                    size="large"
                    onClick={handlePayment}
                    disabled={!startHour || !endHour || loading}
                    fullWidth
                >
                    {loading ? <CircularProgress size={24} /> : 'Перейти к оплате'}
                </Button>
            </Stack>
        </LocalizationProvider>
    );
};

export default BookingForm;