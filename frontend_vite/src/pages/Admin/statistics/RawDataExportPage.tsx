"use client"

import { Link } from "react-router-dom";
import type React from "react"
import { useState } from "react"
import {
    Container,
    Typography,
    Box,
    Button,
    Paper,
    Grid,
    TextField,
    FormControlLabel,
    Checkbox,
    Radio,
    RadioGroup,
    FormControl,
    FormLabel,
    Alert,
    CircularProgress
} from "@mui/material"
import ArrowBackIcon from "@mui/icons-material/ArrowBack"
import DownloadIcon from "@mui/icons-material/Download"
import DescriptionIcon from "@mui/icons-material/Description"
import PaidIcon from "@mui/icons-material/Paid"
import EventIcon from "@mui/icons-material/Event"
import SimpleDateRangeFilter from "../../../components/statistics/SimpleDateRangeFilter"
import {
    exportRawData,
    exportRentalsData,
    exportPaymentsData
} from "../../../api/statistics"

import { RawDataExportDto } from "types/statistics"

const RawDataExportPage: React.FC = () => {
    const [loading, setLoading] = useState(false)
    const [exportType, setExportType] = useState<'all' | 'rentals' | 'payments'>('all')
    const [completedOnly, setCompletedOnly] = useState(false)
    const [userId, setUserId] = useState('')
    const [coworkingId, setCoworkingId] = useState('')
    const [error, setError] = useState<string | null>(null)
    const [success, setSuccess] = useState<string | null>(null)

    // Фильтры дат
    const [startDate, setStartDate] = useState(() => {
        const d = new Date()
        d.setMonth(d.getMonth() - 1)
        return d.toISOString().split("T")[0]
    })
    const [endDate, setEndDate] = useState(() => new Date().toISOString().split("T")[0])

    // Функция для применения фильтров
    const handleApplyFilter = () => {
        // В данном случае просто проверяем валидность дат
        if (new Date(startDate) > new Date(endDate)) {
            setError("Дата начала не может быть позже даты окончания")
            return
        }

        setError(null)
        setSuccess("Фильтры применены успешно")

        // Можно добавить дополнительную логику, если нужно
        console.log("Фильтры применены:", { startDate, endDate })
    }

    // Функция для сброса фильтров
    const handleResetFilter = () => {
        const d = new Date()
        d.setMonth(d.getMonth() - 1)
        setStartDate(d.toISOString().split("T")[0])
        setEndDate(new Date().toISOString().split("T")[0])
        setExportType('all')
        setCompletedOnly(false)
        setUserId('')
        setCoworkingId('')
        setError(null)
        setSuccess(null)
    }

    const handleExport = async () => {
        setLoading(true)
        setError(null)
        setSuccess(null)

        try {
            // Проверяем валидность дат перед экспортом
            if (new Date(startDate) > new Date(endDate)) {
                throw new Error("Дата начала не может быть позже даты окончания")
            }

            const params: RawDataExportDto = {
                startDate,
                endDate,
                dataType: exportType,
                completedOnly,
                userId: userId.trim() || undefined,
                coworkingId: coworkingId.trim() ? parseInt(coworkingId.trim()) : undefined,
            }

            let blob: Blob;
            let filename: string;

            // Выбираем нужную функцию экспорта
            if (exportType === 'rentals') {
                blob = await exportRentalsData(params);
                filename = `rentals-data-${new Date().toISOString().split('T')[0]}.csv`;
            } else if (exportType === 'payments') {
                blob = await exportPaymentsData(params);
                filename = `payments-data-${new Date().toISOString().split('T')[0]}.csv`;
            } else {
                blob = await exportRawData(params);
                filename = `all-data-${new Date().toISOString().split('T')[0]}.csv`;
            }

            // Проверяем, что blob не пустой
            if (!blob || blob.size === 0) {
                throw new Error("Нет данных для экспорта в выбранном периоде")
            }

            // Создаем ссылку для скачивания
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = filename;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            window.URL.revokeObjectURL(url);

            setSuccess(`Данные успешно экспортированы в файл: ${filename}`);

        } catch (error: any) {
            console.error('Ошибка при экспорте:', error);
            setError(error.response?.data?.message || error.message || 'Произошла ошибка при экспорте данных');
        } finally {
            setLoading(false);
        }
    }

    const isExportDisabled = !startDate || !endDate || loading;

    return (
        <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
            <Box sx={{ mb: 3 }}>
                {/* Заголовок и кнопка назад */}
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                        <Link to="/admin/statistics" style={{ textDecoration: "none" }}>
                            <Button
                                startIcon={<ArrowBackIcon />}
                                variant="outlined"
                            >
                                Назад
                            </Button>
                        </Link>
                        <Typography variant="h4" fontWeight={700}>
                            📊 Экспорт сырых данных
                        </Typography>
                    </Box>
                </Box>

                {/* Уведомления об ошибках/успехе */}
                {error && (
                    <Alert severity="error" sx={{ mb: 2 }}>
                        {error}
                    </Alert>
                )}

                {success && (
                    <Alert severity="success" sx={{ mb: 2 }}>
                        {success}
                    </Alert>
                )}

                <Paper sx={{ p: 3, mb: 3 }}>
                    <Typography variant="h6" gutterBottom>
                        ⚙️ Параметры экспорта
                    </Typography>

                    {/* Фильтр по дате */}
                    <SimpleDateRangeFilter
                        startDate={startDate}
                        endDate={endDate}
                        onStartDateChange={setStartDate}
                        onEndDateChange={setEndDate}
                        onApply={handleApplyFilter}
                        onReset={handleResetFilter}
                        showPresets={true}
                    />

                    {/* Выбор типа данных */}
                    <FormControl component="fieldset" sx={{ mt: 3, mb: 3 }}>
                        <FormLabel component="legend">Тип данных для экспорта</FormLabel>
                        <RadioGroup
                            row
                            value={exportType}
                            onChange={(e) => setExportType(e.target.value as any)}
                        >
                            <FormControlLabel
                                value="all"
                                control={<Radio />}
                                label={
                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                        <DescriptionIcon />
                                        <span>Все данные (аренды + платежи)</span>
                                    </Box>
                                }
                            />
                            <FormControlLabel
                                value="rentals"
                                control={<Radio />}
                                label={
                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                        <EventIcon />
                                        <span>Только аренды</span>
                                    </Box>
                                }
                            />
                            <FormControlLabel
                                value="payments"
                                control={<Radio />}
                                label={
                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                        <PaidIcon />
                                        <span>Только платежи</span>
                                    </Box>
                                }
                            />
                        </RadioGroup>
                    </FormControl>

                    {/* Дополнительные фильтры */}
                    <Grid container spacing={2} sx={{ mb: 3 }}>
                        <div style={{ flex: '0 0 100%', maxWidth: '80%', padding: '8px' }}>
                            <div style={{ display: 'flex', flexDirection: 'column', width: '100%' }}>
                                <label style={{ fontSize: '0.875rem', marginBottom: '4px', color: '#555' }}>
                                    ID пользователя (опционально)
                                </label>
                                <input
                                    type="text"
                                    value={userId}
                                    onChange={(e) => setUserId(e.target.value)}
                                    placeholder="Введите ID пользователя"
                                    style={{
                                        width: '100%',
                                        padding: '10px 12px',
                                        borderRadius: '8px',
                                        border: '1px solid #ccc',
                                        fontSize: '1rem',
                                    }}
                                />
                                <small style={{ marginTop: '4px', color: '#777' }}>
                                    Оставьте пустым для всех пользователей
                                </small>
                            </div>
                        </div>

                        <div style={{ flex: '0 0 100%', maxWidth: '80%', padding: '8px' }}>
                            <div style={{ display: 'flex', flexDirection: 'column', width: '100%' }}>
                                <label style={{ fontSize: '0.875rem', marginBottom: '4px', color: '#555' }}>
                                    ID коворкинга (опционально)
                                </label>
                                <input
                                    type="number"
                                    value={coworkingId}
                                    onChange={(e) => setCoworkingId(e.target.value)}
                                    placeholder="Введите ID коворкинга"
                                    style={{
                                        width: '100%',
                                        padding: '10px 12px',
                                        borderRadius: '8px',
                                        border: '1px solid #ccc',
                                        fontSize: '1rem',
                                    }}
                                />
                                <small style={{ marginTop: '4px', color: '#777' }}>
                                    Оставьте пустым для всех коворкингов
                                </small>
                            </div>
                        </div>
                    </Grid>

                    {/* Дополнительные опции */}
                    <FormControlLabel
                        control={
                            <Checkbox
                                checked={completedOnly}
                                onChange={(e) => setCompletedOnly(e.target.checked)}
                                disabled={loading}
                            />
                        }
                        label="Только завершенные/оплаченные записи"
                        sx={{ mb: 3 }}
                    />

                    {/* Кнопка экспорта */}
                    <Box sx={{ display: 'flex', gap: 2, justifyContent: 'flex-end' }}>
                        <Button
                            variant="outlined"
                            onClick={handleResetFilter}
                            disabled={loading}
                        >
                            Сбросить
                        </Button>
                        <Button
                            variant="contained"
                            color="primary"
                            startIcon={loading ? <CircularProgress size={20} /> : <DownloadIcon />}
                            onClick={handleExport}
                            disabled={isExportDisabled}
                            size="large"
                        >
                            {loading ? 'Экспорт...' : 'Экспортировать в CSV'}
                        </Button>
                    </Box>
                </Paper>
            </Box>
        </Container>
    )
}

export default RawDataExportPage