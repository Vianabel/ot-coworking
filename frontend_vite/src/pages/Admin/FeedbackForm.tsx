import React, { useState, useEffect } from 'react';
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
    Fade,
    IconButton,
    Divider,
    Alert,
    CircularProgress
} from '@mui/material';
import { Close, Save, RateReview } from '@mui/icons-material';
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
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (open) {
            setFeedbackText(feedback?.feedbackText || '');
            setRating(feedback?.rating || null);
            setError('');
        }
    }, [open, feedback]);

    const handleSubmit = async () => {
        if (!feedback) return;

        if (!rating) {
            setError('Укажите рейтинг');
            return;
        }

        if (feedbackText.length < 5) {
            setError('Текст отзыва должен содержать не менее 5 символов');
            return;
        }

        setLoading(true);
        try {
            await onSubmit(feedback.id, { feedbackText, rating });
            onClose();
        } catch (err) {
            setError('Ошибка при сохранении отзыва');
        } finally {
            setLoading(false);
        }
    };

    const handleClose = () => {
        if (!loading) {
            onClose();
        }
    };

    return (
        <Dialog
            open={open}
            onClose={handleClose}
            maxWidth="md"
            fullWidth
            TransitionComponent={Fade}
            transitionDuration={400}
            PaperProps={{
                sx: {
                    borderRadius: 3,
                    boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
                    overflow: 'hidden'
                }
            }}
        >
            <DialogTitle sx={{
                backgroundColor: 'primary.main',
                color: 'white',
                py: 3,
                position: 'relative'
            }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    <RateReview sx={{ fontSize: 28 }} />
                    <Typography variant="h5" fontWeight={600}>
                        Редактирование отзыва
                    </Typography>
                </Box>
                <IconButton
                    aria-label="close"
                    onClick={handleClose}
                    disabled={loading}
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
                    <Close />
                </IconButton>
            </DialogTitle>

            <Divider />

            <DialogContent sx={{ py: 4 }}>
                <Box sx={{ mt: 1 }}>
                    <Typography variant="h6" gutterBottom>
                        Рейтинг:
                    </Typography>
                    <Rating
                        value={rating}
                        onChange={(_, newValue) => {
                            setRating(newValue);
                            setError('');
                        }}
                        precision={1}
                        size="large"
                        disabled={loading}
                        sx={{
                            '& .MuiRating-icon': {
                                fontSize: '2.5rem'
                            }
                        }}
                    />
                </Box>

                <TextField
                    autoFocus
                    margin="dense"
                    label="Текст отзыва"
                    fullWidth
                    multiline
                    rows={6}
                    value={feedbackText}
                    onChange={(e) => {
                        setFeedbackText(e.target.value);
                        setError('');
                    }}
                    disabled={loading}
                    placeholder="Опишите ваши впечатления от коворкинга..."
                    sx={{
                        mt: 3,
                        '& .MuiOutlinedInput-root': {
                            borderRadius: 2,
                            fontSize: '1rem'
                        }
                    }}
                />

                {error && (
                    <Fade in={!!error}>
                        <Alert severity="error" sx={{ mt: 2, borderRadius: 2 }}>
                            {error}
                        </Alert>
                    </Fade>
                )}

                {feedback && (
                    <Box sx={{ mt: 3, p: 2, backgroundColor: 'grey.50', borderRadius: 2 }}>
                        <Typography variant="body2" color="text.secondary">
                            Отзыв от: <strong>{feedback.name}</strong>
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                            Дата: <strong>{new Date(feedback.dateOfFeedback).toLocaleDateString('ru-RU')}</strong>
                        </Typography>
                    </Box>
                )}
            </DialogContent>

            <DialogActions sx={{ px: 4, py: 3, gap: 2 }}>
                <Button
                    onClick={handleClose}
                    disabled={loading}
                    variant="outlined"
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
                    onClick={handleSubmit}
                    disabled={!rating || feedbackText.length < 5 || loading}
                    variant="contained"
                    startIcon={loading ? <CircularProgress size={20} /> : <Save />}
                    sx={{
                        borderRadius: 2,
                        px: 4,
                        textTransform: 'none',
                        fontWeight: 600,
                        minWidth: 140
                    }}
                >
                    {loading ? 'Сохранение...' : 'Сохранить'}
                </Button>
            </DialogActions>
        </Dialog>
    );
};

export default FeedbackForm;