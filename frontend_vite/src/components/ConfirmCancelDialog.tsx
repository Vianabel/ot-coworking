import React from 'react';
import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogContentText,
    DialogActions,
    Button,
} from '@mui/material';

interface ConfirmCancelDialogProps {
    open: boolean;
    onClose: (confirm: boolean) => void;
}

const ConfirmCancelDialog: React.FC<ConfirmCancelDialogProps> = ({ open, onClose }) => {
    return (
        <Dialog
            open={open}
            onClose={() => onClose(false)}
            aria-labelledby="confirm-cancel-dialog-title"
            aria-describedby="confirm-cancel-dialog-description"
        >
            <DialogTitle id="confirm-cancel-dialog-title">Подтвердите отмену аренды</DialogTitle>
            <DialogContent>
                <DialogContentText id="confirm-cancel-dialog-description">
                    Вы точно хотите отменить аренду?
                </DialogContentText>
            </DialogContent>
            <DialogActions>
                <Button onClick={() => onClose(false)} color="inherit">
                    Отказаться
                </Button>
                <Button onClick={() => onClose(true)} color="error" autoFocus>
                    Да, отменить
                </Button>
            </DialogActions>
        </Dialog>
    );
};

export default ConfirmCancelDialog;
