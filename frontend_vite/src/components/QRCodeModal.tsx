import React from 'react';
import {
    Dialog,
    DialogTitle,
    DialogContent,
    IconButton,
    Typography,
    Box,
    Button,
    Chip,
    Alert
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import { QRCodeSVG } from 'qrcode.react';

interface QRCodeModalProps {
    open: boolean;
    onClose: () => void;
    payment: {
        paymentId: string;
        coworkingName: string;
        dateOfRent: string;
        timeStart: string;
        timeEnd: string;
        amount: number;
    };
    qrData: {
        signedData: string;
        accessCode: string;
    };
}

const QRCodeModal: React.FC<QRCodeModalProps> = ({
                                                     open,
                                                     onClose,
                                                     payment,
                                                     qrData
                                                 }) => {
    const handleCopyCode = () => {
        navigator.clipboard.writeText(qrData.accessCode);
        // Можно добавить уведомление об успешном копировании
    };

    const handleDownloadQR = () => {
        const svg = document.getElementById('rental-qr-code');
        const svgData = new XMLSerializer().serializeToString(svg!);
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        const img = new Image();

        img.onload = () => {
            canvas.width = img.width;
            canvas.height = img.height;
            ctx?.drawImage(img, 0, 0);
            const pngFile = canvas.toDataURL('image/png');
            const downloadLink = document.createElement('a');
            downloadLink.download = `QR-код_${payment.coworkingName}.png`;
            downloadLink.href = pngFile;
            downloadLink.click();
        };

        img.src = 'data:image/svg+xml;base64,' + btoa(svgData);
    };

    return (
        <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
            <DialogTitle>
                <Box display="flex" justifyContent="space-between" alignItems="center">
                    QR-код для доступа
                    <IconButton onClick={onClose}>
                        <CloseIcon />
                    </IconButton>
                </Box>
            </DialogTitle>
            <DialogContent>
                <Box sx={{ textAlign: 'center', py: 2 }}>
                    <Typography variant="h6" gutterBottom>
                        {payment.coworkingName}
                    </Typography>

                    {/* Информация об аренде */}
                    <Box sx={{ mb: 3, p: 2, bgcolor: 'grey.50', borderRadius: 1 }}>
                        <Typography variant="body2" color="text.secondary">
                            Дата: {new Date(payment.dateOfRent).toLocaleDateString('ru-RU')}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                            Время: {new Date(payment.timeStart).toLocaleTimeString('ru-RU', {
                            hour: '2-digit', minute: '2-digit'
                        })} - {new Date(payment.timeEnd).toLocaleTimeString('ru-RU', {
                            hour: '2-digit', minute: '2-digit'
                        })}
                        </Typography>
                    </Box>

                    {/* QR-код */}
                    <Box sx={{ my: 3 }}>
                        <QRCodeSVG
                            id="rental-qr-code"
                            value={qrData.signedData}
                            size={256}
                            level="M"
                            includeMargin
                        />
                    </Box>

                    {/* 6-значный код */}
                    <Box sx={{ mb: 3 }}>
                        <Typography variant="body2" color="text.secondary" gutterBottom>
                            Код для подтверждения:
                        </Typography>
                        <Chip
                            label={qrData.accessCode}
                            variant="outlined"
                            sx={{
                                fontSize: '1.5rem',
                                fontWeight: 'bold',
                                letterSpacing: '0.5em',
                                px: 2,
                                py: 3
                            }}
                        />
                        <Button
                            startIcon={<ContentCopyIcon />}
                            onClick={handleCopyCode}
                            size="small"
                            sx={{ ml: 1 }}
                        >
                            Копировать
                        </Button>
                    </Box>

                    <Box sx={{ display: 'flex', justifyContent: 'center', mb: 2 }}>
                        <Alert severity="info">
                            Покажите QR-код для подтверждения аренды
                        </Alert>
                    </Box>

                    {/* Кнопки действий */}
                    <Box sx={{ display: 'flex', gap: 1, justifyContent: 'center' }}>
                        <Button
                            variant="outlined"
                            onClick={handleDownloadQR}
                        >
                            Сохранить QR-код
                        </Button>
                        <Button
                            variant="contained"
                            onClick={onClose}
                        >
                            Закрыть
                        </Button>
                    </Box>
                </Box>
            </DialogContent>
        </Dialog>
    );
};

export default QRCodeModal;