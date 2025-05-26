import React, { useRef } from 'react';
import { Box, Button, Typography, Table, TableBody, TableRow, TableCell } from '@mui/material';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { ReceiptData } from '../types/ReceiptData';

interface ReceiptDownloaderProps {
    receiptData: ReceiptData;
}

const ReceiptDownloader: React.FC<ReceiptDownloaderProps> = ({ receiptData }) => {
    const receiptRef = useRef<HTMLDivElement>(null);

    const handleDownload = async () => {
        if (receiptRef.current) {
            const canvas = await html2canvas(receiptRef.current, { scale: 2 });
            const imgData = canvas.toDataURL('image/png');
            const pdf = new jsPDF('p', 'pt', 'a4');
            const pdfWidth = pdf.internal.pageSize.getWidth();
            const imgProps = pdf.getImageProperties(imgData);
            const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;
            pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
            pdf.save(`receipt_${receiptData.id}.pdf`);
        }
    };

    return (
        <Box>
            <Box
                ref={receiptRef}
                sx={{
                    p: 2,
                    border: '1px solid #ccc',
                    borderRadius: '4px',
                    backgroundColor: '#fff',
                    maxWidth: '800px',
                    mx: 'auto',
                }}
            >
                <Typography variant="h5" align="center" gutterBottom>
                    Чек
                </Typography>
                <Table>
                    <TableBody>
                        <TableRow>
                            <TableCell><strong>ID чека</strong></TableCell>
                            <TableCell>{receiptData.id}</TableCell>
                        </TableRow>
                        <TableRow>
                            <TableCell><strong>ID платежа</strong></TableCell>
                            <TableCell>{receiptData.payment_id}</TableCell>
                        </TableRow>
                        <TableRow>
                            <TableCell><strong>Номер ФД</strong></TableCell>
                            <TableCell>{receiptData.fiscal_document_number}</TableCell>
                        </TableRow>
                        <TableRow>
                            <TableCell><strong>Номер ФСН</strong></TableCell>
                            <TableCell>{receiptData.fiscal_storage_number}</TableCell>
                        </TableRow>
                        <TableRow>
                            <TableCell><strong>Фискальный атрибут</strong></TableCell>
                            <TableCell>{receiptData.fiscal_attribute}</TableCell>
                        </TableRow>
                        <TableRow>
                            <TableCell><strong>Дата регистрации</strong></TableCell>
                            <TableCell>{new Date(receiptData.registered_at).toLocaleString()}</TableCell>
                        </TableRow>
                        <TableRow>
                            <TableCell><strong>Поставщик</strong></TableCell>
                            <TableCell>{receiptData.fiscal_provider_id}</TableCell>
                        </TableRow>
                    </TableBody>
                </Table>

                <Typography variant="h6" sx={{ mt: 2 }}>
                    Услуги:
                </Typography>

                {receiptData.items.map((item, idx) => (
                    <Box key={idx} sx={{ my: 1, p: 1, border: '1px dashed #ccc' }}>
                        <Typography><strong>Описание:</strong> {item.description}</Typography>
                        <Typography><strong>Количество:</strong> {item.quantity}</Typography>
                        <Typography><strong>Тип расчёта:</strong> безналичный</Typography>
                        <Typography>
                            <strong>Сумма:</strong> {item.amount.value} {item.amount.currency}
                        </Typography>
                        <Typography>
                            <strong>Дата аренды:</strong>{' '}
                            {receiptData.dateOfRent ? new Date(receiptData.dateOfRent).toLocaleDateString() : 'N/A'}
                        </Typography>
                        <Typography>
                            <strong>Время начала:</strong>{' '}
                            {receiptData.timeStart ? new Date(receiptData.timeStart).toLocaleTimeString() : 'N/A'}
                        </Typography>
                        <Typography>
                            <strong>Время окончания:</strong>{' '}
                            {receiptData.timeEnd ? new Date(receiptData.timeEnd).toLocaleTimeString() : 'N/A'}
                        </Typography>
                    </Box>
                ))}
            </Box>
            <Box sx={{ mt: 2, textAlign: 'center' }}>
                <Button variant="contained" onClick={handleDownload}>
                    Скачать чек PDF
                </Button>
            </Box>
        </Box>
    );
};

export default ReceiptDownloader;
