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
    Paper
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
    const [selectedReceipt, setSelectedReceipt] = useState<any>(null);
    const navigate = useNavigate();

    const [pagination, setPagination] = useState({
        page: 1,
        limit: 6,
        total: 0,
        totalPages: 1,
    });

    const loadPayments = async (page = 1) => {
        setLoading(true);
        setError('');
        try {
            const { items, totalCount } = await getClientPayments(page, pagination.limit);
            // @ts-ignore
            setPayments(items);
            setPagination(prev => ({
                ...prev,
                page,
                total: totalCount,
                totalPages: Math.ceil(totalCount / pagination.limit)
            }));
        } catch (err) {
            console.error('Error fetching payments:', err);
            setError('Не удалось загрузить платежи');
            setPayments([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadPayments(pagination.page);
    }, [pagination.page]);

    const handlePageChange = (event: React.ChangeEvent<unknown>, value: number) => {
        setPagination(prev => ({ ...prev, page: value }));
    };

    const handleCancelSuccess = (paymentId: string) => {
        loadPayments(pagination.page);
    };

    const handleReceiptSuccess = (receiptData: any) => {
        setSelectedReceipt(receiptData);
    };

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
                            alignSelf: 'flex-start'
                        }}
                    >
                        Назад к коворкингам
                    </Button>

                    <Box sx={{
                        textAlign: 'center',
                        mb: 3,
                        maxWidth: '600px',
                        mx: 'auto'
                    }}>
                        <Box sx={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 2,
                            mb: 1
                        }}>
                            <History sx={{ fontSize: 40, color: '#1976d2' }} />
                            <Typography
                                variant="h3"
                                sx={{
                                    color: '#1976d2',
                                    fontWeight: 700,
                                    fontSize: { xs: '2rem', md: '2.5rem' }
                                }}
                            >
                                История аренд
                            </Typography>
                        </Box>

                        <Typography
                            variant="h6"
                            sx={{
                                color: '#6c757d',
                                mb: 2
                            }}
                        >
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
                                    display: 'inline-block'
                                }}
                            >
                                Всего аренд: {pagination.total}
                            </Box>
                        )}
                    </Box>
                </Box>
            </Fade>

            {/* Уведомления */}
            <Box sx={{ mb: 3, display: 'flex', justifyContent: 'center' }}>
                {error && (
                    <Fade in={!!error}>
                        <Alert
                            severity="error"
                            sx={{
                                borderRadius: 2,
                                maxWidth: '600px',
                                width: '100%'
                            }}
                        >
                            {error}
                        </Alert>
                    </Fade>
                )}
            </Box>

            {loading ? (
                <Box sx={{
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    minHeight: '300px'
                }}>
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
                            <Box sx={{
                                display: 'flex',
                                justifyContent: 'center',
                                mt: 4
                            }}>
                                <Paper
                                    sx={{
                                        p: 8,
                                        textAlign: 'center',
                                        borderRadius: 4,
                                        background: 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)',
                                        maxWidth: '600px',
                                        width: '100%'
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
                            </Box>
                        </Fade>
                    ) : (
                        <>
                            {/* Центрирование контейнера с карточками */}
                            <Box sx={{
                                display: 'flex',
                                justifyContent: 'center',
                                mb: 3
                            }}>
                                <Box sx={{
                                    width: '100%',
                                    maxWidth: '1350px',
                                    display: 'grid',
                                    gridTemplateColumns: {
                                        xs: '1fr',
                                        sm: '1fr 1fr',
                                        lg: '1fr 1fr'
                                    },
                                    gap: 3,
                                    justifyItems: 'center'
                                }}>
                                    {payments.map((payment, index) => (
                                        <Box
                                            key={payment.paymentId}
                                            sx={{
                                                width: '100%',
                                                maxWidth: '617px'
                                            }}
                                        >
                                            <Zoom
                                                in={true}
                                                timeout={800}
                                                style={{ transitionDelay: `${index * 100}ms` }}
                                            >
                                                <Box>
                                                    <PaymentCard
                                                        payment={payment}
                                                        onCancelSuccess={handleCancelSuccess}
                                                        onReceiptSuccess={handleReceiptSuccess}
                                                    />
                                                </Box>
                                            </Zoom>
                                        </Box>
                                    ))}
                                </Box>
                            </Box>

                            {/* Пагинация - центрированная */}
                            {pagination.totalPages > 1 && (
                                <Fade in={true}>
                                    <Box sx={{
                                        display: 'flex',
                                        justifyContent: 'center',
                                        mt: 4
                                    }}>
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
                                                        fontWeight: 600
                                                    }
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
                        maxWidth: '800px'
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