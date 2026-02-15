import React, { useState, useEffect } from 'react';
import {
    Container,
    Typography,
    Pagination,
    Box,
    CircularProgress,
    Alert,
    Stack,
    Dialog,
    DialogTitle,
    DialogContent,
    IconButton,
    Button,
    Fade,
    Zoom,
    Paper,
    ToggleButton,
    ToggleButtonGroup,
    TextField,
    Select,
    MenuItem,
    FormControl,
    InputLabel,
    SelectChangeEvent,
} from '@mui/material';
import { DatePicker, LocalizationProvider } from '@mui/x-date-pickers';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { ru } from 'date-fns/locale/ru';
import {
    startOfDay,
    endOfDay,
    subDays,
    startOfMonth,
    endOfMonth,
} from 'date-fns';
import PaymentCard from '../../components/PaymentCard';
import ReceiptDownloader from '../../components/ReceiptDownloader';
import { PaymentItem } from '../../types/PaymentItem';
import { AdjustRentalModal } from '../../components/AdjustRentalModal';
import { getUserRentals } from '../../api/rental';
import CloseIcon from '@mui/icons-material/Close';
import { useNavigate } from 'react-router-dom';
import { ArrowBack, History, Receipt } from '@mui/icons-material';

type PresetPeriod = '7days' | '30days' | '90days' | '365days' | 'month' | 'custom';

const ClientPaymentsPage: React.FC = () => {
    const [payments, setPayments] = useState<PaymentItem[]>([]);
    const [loading, setLoading] = useState<boolean>(false);
    const [error, setError] = useState<string>('');

    const [filterType, setFilterType] = useState<'current' | 'past'>('current');
    const [searchTerm, setSearchTerm] = useState('');

    // Даты всегда в состоянии, инициализируем 30 днями
    const [dateFrom, setDateFrom] = useState<Date | null>(null);
    const [dateTo, setDateTo] = useState<Date | null>(null);
    const [presetPeriod, setPresetPeriod] = useState<PresetPeriod>('30days');

    const [selectedReceipt, setSelectedReceipt] = useState<any>(null);
    const [extendModalOpen, setExtendModalOpen] = useState(false);
    const [selectedRental, setSelectedRental] = useState<any>(null);
    const [adjustRental, setAdjustRental] = useState<any>(null);
    const [adjustModalOpen, setAdjustModalOpen] = useState(false);

    const fetchRentals = () => {
        loadPayments(pagination.page);
    };

    const handleAdjustClick = (rental: PaymentItem) => {
        setAdjustRental({
            rentalId: rental.rentalId,
            paymentId: rental.paymentId,
            coworkingName: rental.coworkingName,
            coworkingId: rental.coworkingId,
            timeStart: rental.timeStart,
            timeEnd: rental.timeEnd,
            pricePerHour: rental.pricePerHour,
        });
        setAdjustModalOpen(true);
    };

    const navigate = useNavigate();

    const [pagination, setPagination] = useState({
        page: 1,
        limit: 6,
        total: 0,
        totalPages: 1,
    });

    const calculateDateRange = (period: PresetPeriod) => {
        const now = new Date();
        const todayStart = startOfDay(now);
        const todayEnd = endOfDay(now);

        switch (period) {
            case '7days':
                return { from: startOfDay(subDays(now, 7)), to: todayEnd };
            case '30days':
                return { from: startOfDay(subDays(now, 30)), to: todayEnd };
            case '90days':
                return { from: startOfDay(subDays(now, 90)), to: todayEnd };
            case '365days':
                return { from: startOfDay(subDays(now, 365)), to: todayEnd };
            case 'month':
                return { from: startOfDay(startOfMonth(now)), to: endOfDay(endOfMonth(now)) };
            case 'custom':
                return { from: dateFrom, to: dateTo };
            default:
                return { from: null, to: null };
        }
    };

    const applyPresetPeriod = (period: PresetPeriod) => {
        setPresetPeriod(period);
        if (period !== 'custom') {
            const { from, to } = calculateDateRange(period);
            setDateFrom(from);
            setDateTo(to);
            setPagination(prev => ({ ...prev, page: 1 }));
        }
    };

    const handlePresetPeriodChange = (event: SelectChangeEvent<PresetPeriod>) => {
        const period = event.target.value as PresetPeriod;
        applyPresetPeriod(period);
    };

    const handleDateFromChange = (date: Date | null) => {
        setDateFrom(date);
        if (presetPeriod !== 'custom') {
            setPresetPeriod('custom');
        }
        setPagination(prev => ({ ...prev, page: 1 }));
    };

    const handleDateToChange = (date: Date | null) => {
        setDateTo(date);
        if (presetPeriod !== 'custom') {
            setPresetPeriod('custom');
        }
        setPagination(prev => ({ ...prev, page: 1 }));
    };

    const handleResetFilters = () => {
        setSearchTerm('');
        applyPresetPeriod('30days');
    };

    const handleApplyFilters = () => {
        setPagination(prev => ({ ...prev, page: 1 }));
        loadPayments(1);
    };

    const loadPayments = async (page = 1) => {
        setLoading(true);
        setError('');
        try {
            const filters: any = {
                isCurrent: filterType === 'current',
            };
            if (filterType === 'past') {
                if (searchTerm) filters.search = searchTerm;
                if (dateFrom) filters.dateFrom = dateFrom;
                if (dateTo) filters.dateTo = dateTo;
            }

            const { items, totalCount } = await getUserRentals(page, pagination.limit, filters);
            setPayments(items);
            setPagination(prev => ({
                ...prev,
                page,
                total: totalCount,
                totalPages: Math.ceil(totalCount / pagination.limit),
            }));
        } catch (err) {
            console.error('Error fetching rentals:', err);
            setError('Не удалось загрузить аренды');
            setPayments([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const { from, to } = calculateDateRange('30days');
        setDateFrom(from);
        setDateTo(to);
    }, []);

    useEffect(() => {
        loadPayments(pagination.page);
    }, [pagination.page, filterType, searchTerm, dateFrom, dateTo]);

    const handlePageChange = (event: React.ChangeEvent<unknown>, value: number) => {
        setPagination(prev => ({ ...prev, page: value }));
    };

    const handleCancelSuccess = () => {
        loadPayments(pagination.page);
    };

    const handleReceiptSuccess = (receiptData: any) => {
        setSelectedReceipt(receiptData);
    };

    const handleCloseReceipt = () => {
        setSelectedReceipt(null);
    };

    const handleExtendClick = (rental: PaymentItem) => {
        setSelectedRental({
            rentalId: rental.rentalId,
            paymentId: rental.paymentId,
            coworkingName: rental.coworkingName,
            coworkingId: rental.coworkingId,
            timeEnd: rental.timeEnd,
            pricePerHour: rental.pricePerHour,
        });
        setExtendModalOpen(true);
    };

    const handleRentAgain = (rental: PaymentItem) => {
        navigate(`/coworkings/${rental.coworkingId}`, {
            state: {
                preselectedStart: rental.timeStart,
                preselectedEnd: rental.timeEnd,
            },
        });
    };

    const handleBack = () => {
        navigate('/coworkings');
    };

    const handleFilterTypeChange = (event: React.MouseEvent<HTMLElement>, newType: 'current' | 'past') => {
        if (newType !== null) {
            setFilterType(newType);
            setPagination(prev => ({ ...prev, page: 1 }));
        }
    };

    return (
        <Container maxWidth="xl" sx={{ mt: 4, mb: 4 }}>
            <Fade in={true} timeout={800}>
                <Box sx={{ mb: 4, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                    <Button
                        startIcon={<ArrowBack />}
                        onClick={handleBack}
                        variant="outlined"
                        sx={{
                            mb: 3,
                            borderRadius: 2,
                            textTransform: 'none',
                            fontWeight: 600,
                            alignSelf: 'flex-start',
                        }}
                    >
                        Назад к коворкингам
                    </Button>

                    <Box sx={{ textAlign: 'center', mb: 3, maxWidth: '600px', mx: 'auto' }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 2, mb: 1 }}>
                            <History sx={{ fontSize: 40, color: '#1976d2' }} />
                            <Typography
                                variant="h3"
                                sx={{ color: '#1976d2', fontWeight: 700, fontSize: { xs: '2rem', md: '2.5rem' } }}
                            >
                                История аренд
                            </Typography>
                        </Box>
                        <Typography variant="h6" sx={{ color: '#6c757d', mb: 2 }}>
                            Просмотр ваших аренд
                        </Typography>
                        {!loading && payments.length > 0 && (
                            <Box
                                sx={{
                                    border: '1px solid #1976d2',
                                    borderRadius: '16px',
                                    padding: '4px 16px',
                                    fontSize: '0.9rem',
                                    color: '#1976d2',
                                    display: 'inline-block',
                                }}
                            >
                                Всего аренд: {pagination.total}
                            </Box>
                        )}
                    </Box>
                </Box>
            </Fade>

            <Box sx={{ display: 'flex', justifyContent: 'center', mb: 3 }}>
                <ToggleButtonGroup
                    color="primary"
                    value={filterType}
                    exclusive
                    onChange={handleFilterTypeChange}
                    sx={{
                        '& .MuiToggleButton-root': {
                            px: 4,
                            py: 1,
                            borderRadius: 2,
                            textTransform: 'none',
                            fontWeight: 600,
                        },
                    }}
                >
                    <ToggleButton value="current">Текущие аренды</ToggleButton>
                    <ToggleButton value="past">Прошедшие аренды</ToggleButton>
                </ToggleButtonGroup>
            </Box>

            {filterType === 'past' && (
                <Fade in={true}>
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, mb: 4, justifyContent: 'center' }}>
                        <TextField
                            label="Поиск по названию"
                            variant="outlined"
                            size="small"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            sx={{ minWidth: 250 }}
                        />

                        <FormControl size="small" sx={{ minWidth: 180 }}>
                            <InputLabel id="period-select-label">Период</InputLabel>
                            <Select
                                labelId="period-select-label"
                                value={presetPeriod}
                                label="Период"
                                onChange={handlePresetPeriodChange}
                            >
                                <MenuItem value="7days">Последние 7 дней</MenuItem>
                                <MenuItem value="30days">Последние 30 дней</MenuItem>
                                <MenuItem value="90days">Последние 90 дней</MenuItem>
                                <MenuItem value="365days">Последние 365 дней</MenuItem>
                                <MenuItem value="month">Текущий месяц</MenuItem>
                                <MenuItem value="custom">Другое</MenuItem>
                            </Select>
                        </FormControl>

                        <LocalizationProvider dateAdapter={AdapterDateFns} adapterLocale={ru}>
                            <DatePicker
                                label="От"
                                value={dateFrom}
                                onChange={handleDateFromChange}
                                slotProps={{ textField: { size: 'small', sx: { minWidth: 140 } } }}
                            />
                            <DatePicker
                                label="До"
                                value={dateTo}
                                onChange={handleDateToChange}
                                slotProps={{ textField: { size: 'small', sx: { minWidth: 140 } } }}
                            />
                        </LocalizationProvider>

                        <Button variant="contained" onClick={handleApplyFilters} sx={{ borderRadius: 2, px: 3 }}>
                            Применить
                        </Button>

                        <Button variant="outlined" onClick={handleResetFilters} sx={{ borderRadius: 2, px: 3 }}>
                            Сбросить
                        </Button>
                    </Box>
                </Fade>
            )}

            <Box sx={{ mb: 3, display: 'flex', justifyContent: 'center' }}>
                {error && (
                    <Fade in={!!error}>
                        <Alert severity="error" sx={{ borderRadius: 2, maxWidth: '600px', width: '100%' }}>
                            {error}
                        </Alert>
                    </Fade>
                )}
            </Box>

            {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '300px' }}>
                    <Zoom in={true}>
                        <Box sx={{ textAlign: 'center' }}>
                            <CircularProgress size={60} thickness={4} />
                            <Typography variant="h6" sx={{ mt: 2, color: 'text.secondary' }}>
                                Загрузка истории аренд...
                            </Typography>
                        </Box>
                    </Zoom>
                </Box>
            ) : (
                <>
                    {payments.length === 0 ? (
                        <Fade in={true}>
                            <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
                                <Paper
                                    sx={{
                                        p: 8,
                                        textAlign: 'center',
                                        borderRadius: 4,
                                        background: 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)',
                                        maxWidth: '600px',
                                        width: '100%',
                                    }}
                                >
                                    <Receipt sx={{ fontSize: 80, color: 'text.secondary', mb: 2 }} />
                                    <Typography variant="h5" color="text.secondary" gutterBottom>
                                        {filterType === 'current' ? 'Нет текущих аренд' : 'Нет прошедших аренд'}
                                    </Typography>
                                    <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
                                        {filterType === 'current'
                                            ? 'У вас пока нет активных аренд'
                                            : 'У вас пока нет завершённых аренд'}
                                    </Typography>
                                </Paper>
                            </Box>
                        </Fade>
                    ) : (
                        <>
                            <Box sx={{ display: 'flex', justifyContent: 'center', mb: 3 }}>
                                <Box
                                    sx={{
                                        width: '100%',
                                        maxWidth: '1350px',
                                        display: 'grid',
                                        gridTemplateColumns: {
                                            xs: '1fr',
                                            sm: '1fr 1fr',
                                            lg: '1fr 1fr',
                                        },
                                        gap: 3,
                                        justifyItems: 'center',
                                    }}
                                >
                                    {payments.map((payment, index) => (
                                        <Box
                                            key={payment.paymentId || payment.rentalId}
                                            sx={{ width: '100%', maxWidth: '617px' }}
                                        >
                                            <Zoom
                                                in={true}
                                                timeout={800}
                                                style={{ transitionDelay: `${index * 100}ms` }}
                                            >
                                                <Box>
                                                    <PaymentCard
                                                        payment={payment}
                                                        onCancelSuccess={fetchRentals}
                                                        onReceiptSuccess={handleReceiptSuccess}
                                                        onAdjust={() => handleAdjustClick(payment)}
                                                        onRentAgain={() => handleRentAgain(payment)}
                                                    />
                                                </Box>
                                            </Zoom>
                                        </Box>
                                    ))}
                                </Box>
                            </Box>

                            {pagination.totalPages > 1 && (
                                <Fade in={true}>
                                    <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
                                        <Stack spacing={2} alignItems="center">
                                            <Pagination
                                                count={pagination.totalPages}
                                                page={pagination.page}
                                                onChange={handlePageChange}
                                                color="primary"
                                                size="large"
                                                showFirstButton
                                                showLastButton
                                                sx={{
                                                    '& .MuiPaginationItem-root': {
                                                        borderRadius: 2,
                                                        fontWeight: 600,
                                                    },
                                                }}
                                            />
                                        </Stack>
                                    </Box>
                                </Fade>
                            )}
                        </>
                    )}
                </>
            )}

            <Dialog
                open={Boolean(selectedReceipt)}
                onClose={handleCloseReceipt}
                maxWidth="lg"
                fullWidth
                TransitionComponent={Fade}
                PaperProps={{
                    sx: {
                        borderRadius: 3,
                        boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
                        maxWidth: '800px',
                    },
                }}
            >
                <DialogTitle sx={{ m: 0, p: 3, backgroundColor: 'primary.main', color: 'white' }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                        <Receipt sx={{ fontSize: 28 }} />
                        <Typography variant="h5" fontWeight={600}>
                            Чек оплаты
                        </Typography>
                    </Box>
                    <IconButton
                        aria-label="close"
                        onClick={handleCloseReceipt}
                        sx={{
                            position: 'absolute',
                            right: 16,
                            top: 16,
                            color: 'white',
                            '&:hover': { backgroundColor: 'rgba(255,255,255,0.1)' },
                        }}
                    >
                        <CloseIcon />
                    </IconButton>
                </DialogTitle>
                <DialogContent dividers sx={{ p: 0 }}>
                    {selectedReceipt && <ReceiptDownloader receiptData={selectedReceipt} />}
                </DialogContent>
            </Dialog>

            {adjustRental && (
                <AdjustRentalModal
                    open={adjustModalOpen}
                    onClose={() => setAdjustModalOpen(false)}
                    rental={adjustRental}
                    onSuccess={fetchRentals}
                />
            )}
        </Container>
    );
};

export default ClientPaymentsPage;