import React from 'react';
import { Dialog, DialogTitle, DialogContent, DialogContentText, DialogActions, Button } from '@mui/material';

interface ConfirmDeleteProps {
    open: boolean;
    itemName: string;
    onClose: (confirm: boolean) => void;
}

const ConfirmDeleteDialog: React.FC<ConfirmDeleteProps> = ({ open, itemName, onClose }) => {
    return (
        <Dialog
            open={open}
            onClose={() => onClose(false)}
            aria-labelledby="confirm-dialog-title"
            aria-describedby="confirm-dialog-description"
        >
            <DialogTitle id="confirm-dialog-title">Подтвердите удаление</DialogTitle>
            <DialogContent>
                <DialogContentText id="confirm-dialog-description">
                    Вы уверены что хотите удалить {itemName}?
                </DialogContentText>
            </DialogContent>
            <DialogActions>
                <Button onClick={() => onClose(false)} color="inherit">
                    Отмена
                </Button>
                <Button onClick={() => onClose(true)} color="error" autoFocus>
                    Удалить
                </Button>
            </DialogActions>
        </Dialog>
    );
};

export default ConfirmDeleteDialog;
