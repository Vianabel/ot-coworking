import React, { useState, useEffect } from 'react';
import { Container, Grid, Typography, Pagination, Box, CircularProgress, Alert } from '@mui/material';
import PaymentCard from '../../components/PaymentCard';
import { PaymentItem } from '../../types/PaymentItem';
import { getClientPayments } from '../../api/rental';

const ClientPaymentsPage: React.FC = () => {
    const [payments, setPayments] = useState<PaymentItem[]>([]);
    const [loading, setLoading] = useState<boolean>(false);
    const [error, setError] = useState<string>('');
    const [page, setPage] = useState<number>(1);
    const paymentsPerPage = 12;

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
        // Здесь можно, например, открыть модальное окно с деталями чека
    };

    const startIndex = (page - 1) * paymentsPerPage;
    const currentPayments = payments.slice(startIndex, startIndex + paymentsPerPage);
    const totalPages = Math.ceil(payments.length / paymentsPerPage);

    return (
        <Container sx={{ mt: 4 }}>
            <Typography variant="h4" align="center" gutterBottom>
                Мои платежи (Аренды)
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
                        <Grid container spacing={2}>
                            {currentPayments.map((payment) => (
                                <div
                                    key={payment.paymentId}
                                    style={{
                                        flex: '1 0 100%',
                                        margin: '10px',
                                    }}
                                >
                                    <PaymentCard
                                        payment={payment}
                                        onCancelSuccess={handleCancelSuccess}
                                        onReceiptSuccess={handleReceiptSuccess}
                                    />
                                </div>

                            ))}
                        </Grid>
                    )}
                    {totalPages > 1 && (
                        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
                            <Pagination count={totalPages} page={page} onChange={handlePageChange} color="primary" />
                        </Box>
                    )}
                    <Typography align="center" sx={{ mt: 2 }}>
                        Текущая страница: {page}
                    </Typography>
                </>
            )}
        </Container>
    );
};

export default ClientPaymentsPage;
