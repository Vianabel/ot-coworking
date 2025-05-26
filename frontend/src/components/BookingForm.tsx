import React, { useState, useEffect } from 'react';
import {
    Button,
    Typography,
    Stack,
    Alert,
    CircularProgress,
    Grid
} from '@mui/material';
import { LocalizationProvider, DatePicker, TimePicker } from '@mui/x-date-pickers';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { ru } from 'date-fns/locale/ru';
import { createRental, checkAvailability } from '../api/rental';

interface BookingFormProps {
    coworkingId: number;
    price: number;
    openingTime: Date;
    closingTime: Date;
}

const BookingForm: React.FC<BookingFormProps> = ({ coworkingId, price, openingTime, closingTime }) => {
    const [selectedDate, setSelectedDate] = useState<Date | null>(null);
    const [startTime, setStartTime] = useState<Date | null>(null);
    const [endTime, setEndTime] = useState<Date | null>(null);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [busySlots, setBusySlots] = useState<Date[]>([]);

    // Загрузка занятых слотов
    useEffect(() => {
        const loadBusySlots = async () => {
            if (!selectedDate) return;

            try {
                const startDay = new Date(selectedDate);
                startDay.setHours(0, 0, 0, 0);

                const endDay = new Date(selectedDate);
                endDay.setHours(23, 59, 59, 999);

                const { busyTimes } = await checkAvailability(
                    coworkingId,
                    startDay,
                    endDay
                );

                setBusySlots(busyTimes.map((t: string) => new Date(t)));

            } catch (err) {
                setError('Ошибка загрузки расписания');
            }
        };
        loadBusySlots();
    }, [selectedDate, coworkingId]);

    function isWithinIntervalCustom(date: Date, interval: { start: Date; end: Date }): boolean {
        return date.getTime() >= interval.start.getTime() && date.getTime() <= interval.end.getTime();
    }

    // Проверка доступности времени
    const isTimeDisabled = (time: Date) => {
        if (!selectedDate) return true;

        // Проверка рабочих часов
        const workStart = new Date(selectedDate);
        workStart.setHours(openingTime.getHours(), openingTime.getMinutes(), 0);

        const workEnd = new Date(selectedDate);
        workEnd.setHours(closingTime.getHours(), closingTime.getMinutes(), 0);

        if (!isWithinIntervalCustom(time, { start: workStart, end: workEnd })) {
            return true;
        }

        // Проверка занятых слотов
        return busySlots.some(busyTime =>
            time.getHours() === busyTime.getHours() &&
            time.getMinutes() === busyTime.getMinutes()
        );
    };

    // Расчет стоимости
    const calculateTotal = () => {
        if (!startTime || !endTime) return 0;
        const hours = (endTime.getTime() - startTime.getTime()) / (1000 * 60 * 60);
        return hours * price;
    };

    // Обработка оплаты
    const handlePayment = async () => {
        if (!selectedDate || !startTime || !endTime) {
            setError('Пожалуйста, выберите дату и время аренды');
            return;
        }

        setError('');
        setLoading(true);

        try {
            // Формируем payload для запроса
            const payload = {
                dateOfRent: selectedDate,
                timeStart: startTime,
                timeEnd: endTime,
            };

            // Вызываем API: передаём сначала ID коворкинга, потом сам объект данных
            const { confirmationUrl } = await createRental(coworkingId, payload);

            // Перенаправляем пользователя на URL подтверждения оплаты
            window.location.href = confirmationUrl;
        } catch (err: any) {
            console.error('Ошибка при создании аренды:', err);
            // Если сервер вернул более подробный ответ, можно его тоже показать:
            const serverMessage = err.response?.data?.message;
            if (Array.isArray(serverMessage)) {
                setError(serverMessage.join(', '));
            } else if (typeof serverMessage === 'string') {
                setError(serverMessage);
            } else {
                setError('Ошибка создания аренды');
            }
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
                        <div style={{ flex: '1 1 50%' }}>
                            <TimePicker
                                label="Начало аренды"
                                value={startTime}
                                onChange={setStartTime}
                                minutesStep={30}
                                shouldDisableTime={isTimeDisabled}
                                sx={{ width: '100%' }}
                            />
                        </div>
                        <div style={{ flex: '1 1 50%' }}>
                            <TimePicker
                                label="Конец аренды"
                                value={endTime}
                                onChange={setEndTime}
                                minutesStep={30}
                                minTime={startTime || undefined}
                                shouldDisableTime={isTimeDisabled}
                                sx={{ width: '100%' }}
                            />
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
                    disabled={!startTime || !endTime || loading}
                >
                    {loading ? <CircularProgress size={24} /> : 'Перейти к оплате'}
                </Button>
            </Stack>
        </LocalizationProvider>
    );
};

export default BookingForm;