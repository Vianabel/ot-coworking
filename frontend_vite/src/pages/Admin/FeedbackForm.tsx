import React, { useState } from 'react';
import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Button,
    TextField,
    Rating,
    Box,
    Typography,
} from '@mui/material';
import { Feedback } from '../../types/feedback';

interface FeedbackFormProps {
    open: boolean;
    feedback: Feedback | null;
    onClose: () => void;
    onSubmit: (feedbackId: number, dto: { feedbackText: string; rating: number }) => void;
}

const FeedbackForm: React.FC<FeedbackFormProps> = ({ open, feedback, onClose, onSubmit }) => {
    const [feedbackText, setFeedbackText] = useState(feedback?.feedbackText || '');
    const [rating, setRating] = useState<number | null>(feedback?.rating || null);

    const handleSubmit = () => {
        if (feedback && rating && feedbackText.length >= 5) {
            onSubmit(feedback.id, { feedbackText, rating });
        }
    };

    const handleClose = () => {
        setFeedbackText(feedback?.feedbackText || '');
        setRating(feedback?.rating || null);
        onClose();
    };

    return (
        <Dialog open={open} onClose={handleClose} maxWidth="md" fullWidth>
            <DialogTitle>Редактирование отзыва</DialogTitle>
            <DialogContent>
                <Box sx={{ mt: 2 }}>
                    <Typography gutterBottom>Рейтинг:</Typography>
                    <Rating
                        value={rating}
                        onChange={(_, newValue) => setRating(newValue)}
                        precision={1}
                        size="large"
                    />
                </Box>
                <TextField
                    autoFocus
                    margin="dense"
                    label="Текст отзыва"
                    fullWidth
                    multiline
                    rows={4}
                    value={feedbackText}
                    onChange={(e) => setFeedbackText(e.target.value)}
                    sx={{ mt: 2 }}
                />
            </DialogContent>
            <DialogActions>
                <Button onClick={handleClose}>Отмена</Button>
                <Button
                    onClick={handleSubmit}
                    disabled={!rating || feedbackText.length < 5}
                    variant="contained"
                >
                    Сохранить
                </Button>
            </DialogActions>
        </Dialog>
    );
};

export default FeedbackForm;