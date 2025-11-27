import React from 'react';
import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Button,
    Typography,
    Box,
    Fade,
    Alert
} from '@mui/material';
import {
    Warning,
    Delete,
    Cancel
} from '@mui/icons-material';

interface ConfirmDeleteDialogProps {
    open: boolean;
    itemName: string;
    onClose: (confirm: boolean) => void;
}

const ConfirmDeleteDialog: React.FC<ConfirmDeleteDialogProps> = ({
                                                                     open,
                                                                     itemName,
                                                                     onClose
                                                                 }) => {
    return (
        <Dialog
            open={open}
            onClose={() => onClose(false)}
            maxWidth="sm"
            fullWidth
            TransitionComponent={Fade}
            transitionDuration={400}
            PaperProps={{
                sx: {
                    borderRadius: 3,
                    boxShadow: '0 20px 60px rgba(0,0,0,0.3)'
                }
            }}
        >
            <DialogTitle sx={{ py: 3 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    <Warning sx={{ fontSize: 32, color: 'warning.main' }} />
                    <Typography variant="h5" fontWeight={600}>
                        Подтверждение удаления
                    </Typography>
                </Box>
            </DialogTitle>

            <DialogContent sx={{ py: 2 }}>
                <Alert severity="warning" sx={{ borderRadius: 2, mb: 2 }}>
                    Это действие нельзя отменить!
                </Alert>
                <Typography variant="body1">
                    Вы уверены, что хотите удалить <strong>{itemName}</strong>?
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                    Все связанные данные могут быть затронуты.
                </Typography>
            </DialogContent>

            <DialogActions sx={{ px: 4, py: 3, gap: 2 }}>
                <Button
                    onClick={() => onClose(false)}
                    variant="outlined"
                    startIcon={<Cancel />}
                    sx={{
                        borderRadius: 2,
                        px: 4,
                        textTransform: 'none',
                        fontWeight: 600
                    }}
                >
                    Отмена
                </Button>
                <Button
                    onClick={() => onClose(true)}
                    variant="contained"
                    color="error"
                    startIcon={<Delete />}
                    sx={{
                        borderRadius: 2,
                        px: 4,
                        textTransform: 'none',
                        fontWeight: 600
                    }}
                >
                    Удалить
                </Button>
            </DialogActions>
        </Dialog>
    );
};

export default ConfirmDeleteDialog;