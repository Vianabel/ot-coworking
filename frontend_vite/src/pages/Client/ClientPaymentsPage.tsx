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
    Chip,
    Paper,
    Grid
} from '@mui/material';
import PaymentCard from '../../components/PaymentCard';
import ReceiptDownloader from '../../components/ReceiptDownloader';
import { PaymentItem } from '../../types/PaymentItem';
import { getClientPayments } from '../../api/rental';
import CloseIcon from '@mui/icons-material/Close';
import { useNavigate } from "react-router-dom";
import { ArrowBack, History, Receipt } from '@mui/icons-material';

const ClientPaymentsPage: React.FC = () => {
    const [payments, setPayments] = useState<PaymentItem[]>([]);
    const [loading, setLoading] = useState<boolean>(false);
    const [error, setError] = useState<string>('');
    const [page, setPage] = useState<number>(1);
    const [selectedReceipt, setSelectedReceipt] = useState<any>(null);
    const navigate = useNavigate();

    const paymentsPerPage = 6;

    const loadPayments = async () => {
        setLoading(true);
        setError('');
        try {
            const data: PaymentItem[] = await getClientPayments();
            setPayments(data);
        } catch (err) {
            console.error('Error fetching payments:', err);
            setError('Не удалось загрузить платежи');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadPayments();
    }, []);

    const handlePageChange = (event: React.ChangeEvent<unknown>, value: number) => {
        setPage(value);
    };

    const handleCancelSuccess = (paymentId: string) => {
        loadPayments();
    };

    const handleReceiptSuccess = (receiptData: any) => {
        setSelectedReceipt(receiptData);
    };

    const startIndex = (page - 1) * paymentsPerPage;
    const currentPayments = payments.slice(startIndex, startIndex + paymentsPerPage);
    const totalPages = Math.ceil(payments.length / paymentsPerPage);

    const handleCloseReceipt = () => {
        setSelectedReceipt(null);
    };

    const handleBack = () => {
        navigate(`/coworkings`);
    };

    return (
        <Container maxWidth="xl" sx={{ mt: 4, mb: 4 }}>
            {/* Заголовок */}
            <Fade in={true} timeout={800}>
                <Box sx={{ mb: 4 }}>
                    <Button
                        startIcon={<ArrowBack />}
                        onClick={handleBack}
                        variant="outlined"
                        sx={{
                            mb: 3,
                            borderRadius: 2,
                            textTransform: 'none',
                            fontWeight: 600
                        }}
                    >
                        Назад к коворкингам
                    </Button>

                    <div style={{ width: '100%', maxWidth: '600px', margin: '0 auto' }}>
                        <div>
                            <div
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '16px',
                                    color: '#1976d2',
                                    fontWeight: 700,
                                    fontSize: '2.5rem',
                                }}
                            >
                                <History style={{ fontSize: 40 }} />
                                История аренд
                            </div>

                            <div
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '16px',
                                    marginTop: '8px',
                                    flexWrap: 'wrap',
                                }}
                            >
                                <div
                                    style={{
                                        fontSize: '1.25rem',
                                        color: '#6c757d',
                                    }}
                                >
                                    Просмотр ваших аренд
                                </div>

                                {!loading && (
                                    <div
                                        style={{
                                            border: '1px solid #1976d2',
                                            borderRadius: '16px',
                                            padding: '4px 16px',
                                            fontSize: '0.9rem',
                                            color: '#1976d2',
                                            transition: 'opacity 1.2s ease',
                                            opacity: 1,
                                        }}
                                    >
                                        Всего аренд: {payments.length}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </Box>
            </Fade>

            {/* Уведомления */}
            <Box sx={{ mb: 3 }}>
                {error && (
                    <Fade in={!!error}>
                        <Alert severity="error" sx={{ borderRadius: 2 }}>
                            {error}
                        </Alert>
                    </Fade>
                )}
            </Box>

            {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', mt: 8 }}>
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
                    {currentPayments.length === 0 ? (
                        <Fade in={true}>
                            <Paper
                                sx={{
                                    p: 8,
                                    textAlign: 'center',
                                    borderRadius: 4,
                                    background: 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)'
                                }}
                            >
                                <Receipt sx={{ fontSize: 80, color: 'text.secondary', mb: 2 }} />
                                <Typography variant="h5" color="text.secondary" gutterBottom>
                                    Аренды не найдены
                                </Typography>
                                <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
                                    У вас пока нет завершенных или активных аренд коворкингов
                                </Typography>
                            </Paper>
                        </Fade>
                    ) : (
                        <>
                            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0px' }}>
                                {currentPayments.map((payment, index) => (
                                    <div
                                        key={payment.paymentId}
                                        style={{
                                            flex: '0 0 calc(45% - 24px)',
                                            boxSizing: 'border-box',
                                            transition: `transform 0.3s ease ${index * 100}ms`,
                                            transform: 'scale(1)',
                                        }}
                                    >
                                        <div style={{ display: 'flex', justifyContent: 'center' }}>
                                            <PaymentCard
                                                payment={payment}
                                                onCancelSuccess={handleCancelSuccess}
                                                onReceiptSuccess={handleReceiptSuccess}
                                            />
                                        </div>
                                    </div>
                                ))}
                            </div>


                            {/* Пагинация */}
                            {totalPages > 1 && (
                                <Fade in={true}>
                                    <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
                                        <Stack spacing={2} alignItems="center">
                                            <Pagination
                                                count={totalPages}
                                                page={page}
                                                onChange={handlePageChange}
                                                color="primary"
                                                size="large"
                                                showFirstButton
                                                showLastButton
                                                sx={{
                                                    '& .MuiPaginationItem-root': {
                                                        borderRadius: 2,
                                                        fontWeight: 600
                                                    }
                                                }}
                                            />
                                            <Typography variant="body2" color="text.secondary">
                                                Страница {page} из {totalPages}
                                            </Typography>
                                        </Stack>
                                    </Box>
                                </Fade>
                            )}
                        </>
                    )}
                </>
            )}

            {/* Модальное окно для отображения чека */}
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
                    }
                }}
            >
                <DialogTitle sx={{
                    m: 0,
                    p: 3,
                    backgroundColor: 'primary.main',
                    color: 'white'
                }}>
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
                            '&:hover': {
                                backgroundColor: 'rgba(255,255,255,0.1)'
                            }
                        }}
                    >
                        <CloseIcon />
                    </IconButton>
                </DialogTitle>
                <DialogContent dividers sx={{ p: 0 }}>
                    {selectedReceipt && <ReceiptDownloader receiptData={selectedReceipt} />}
                </DialogContent>
            </Dialog>
        </Container>
    );
};

export default ClientPaymentsPage;