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
    IconButton, Button,
} from '@mui/material';
import PaymentCard from '../../components/PaymentCard';
import ReceiptDownloader from '../../components/ReceiptDownloader';
import { PaymentItem } from '../../types/PaymentItem';
import { getClientPayments } from '../../api/rental';
import CloseIcon from '@mui/icons-material/Close';
import { useNavigate } from "react-router-dom";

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
        console.log('Платёж отменён, обновляем список:', paymentId);
        loadPayments();
    };

    const handleReceiptSuccess = (receiptData: any) => {
        console.log('Получен чек:', receiptData);
        setSelectedReceipt(receiptData);
    };

    // Вычисляем записи для текущей страницы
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
        <Container sx={{ mt: 4 }}>
            <Button onClick={handleBack} color='inherit' variant="contained">
                Назад
            </Button>
            <Typography variant="h4" align="center" gutterBottom>
                История аренд
            </Typography>
            {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', my: 4 }}>
                    <CircularProgress />
                </Box>
            ) : error ? (
                <Alert severity="error">{error}</Alert>
            ) : (
                <>
                    {currentPayments.length === 0 ? (
                        <Typography align="center">Нет платежей</Typography>
                    ) : (
                        <Box
                            sx={{
                                display: 'flex',
                                flexWrap: 'wrap',
                                justifyContent: 'center',
                            }}
                        >
                            {currentPayments.map((payment) => (
                                <Box
                                    key={payment.paymentId}
                                    sx={{
                                        flex: '1 0 100%',
                                        margin: '10px',
                                        '@media (min-width:768px)': {
                                            flex: '1 0 calc(50% - 20px)',
                                        },
                                        '@media (min-width:1200px)': {
                                            flex: '1 0 calc(33.33% - 20px)',
                                        },
                                    }}
                                >
                                    <PaymentCard
                                        payment={payment}
                                        onCancelSuccess={handleCancelSuccess}
                                        onReceiptSuccess={handleReceiptSuccess}
                                    />
                                </Box>
                            ))}
                        </Box>
                    )}
                    {totalPages > 1 && (
                        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 3 }}>
                            <Stack spacing={2} alignItems="center">
                                <Pagination
                                    count={totalPages}
                                    page={page}
                                    onChange={handlePageChange}
                                    color="primary"
                                    showFirstButton
                                    showLastButton
                                />
                                <Typography>
                                    Страница {page} из {totalPages}
                                </Typography>
                            </Stack>
                        </Box>
                    )}
                </>
            )}

            {/* Модальное окно для отображения чека */}
            <Dialog open={Boolean(selectedReceipt)} onClose={handleCloseReceipt} maxWidth="lg" fullWidth>
                <DialogTitle sx={{ m: 0, p: 2 }}>
                    Чек
                    <IconButton
                        aria-label="close"
                        onClick={handleCloseReceipt}
                        sx={{
                            position: 'absolute',
                            right: 8,
                            top: 8,
                        }}
                    >
                        <CloseIcon />
                    </IconButton>
                </DialogTitle>
                <DialogContent dividers>
                    {selectedReceipt && <ReceiptDownloader receiptData={selectedReceipt} />}
                </DialogContent>
            </Dialog>

        </Container>
    );
};

export default ClientPaymentsPage;
