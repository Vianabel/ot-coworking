import React, { useEffect, useState, useRef } from 'react';
import {
    Container,
    Typography,
    Box,
    TextField,
    Stack,
    Pagination,
    IconButton,
    Alert,
    Rating,
    Card,
    CardContent,
    Button,
    Fade,
    Zoom,
    Chip,
    CircularProgress,
    Paper,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
} from '@mui/material';
import { Edit, Delete, ArrowBack, RateReview, Search, Person, Close } from '@mui/icons-material';
import { fetchFeedbacks, updateFeedbackWithMedia, deleteFeedback } from '../../api/feedback';
import { Feedback, FeedbackPagination } from '../../types/feedback';
import { useAuth } from '../../auth/AuthContext';
import ConfirmDeleteDialog from '../../components/ConfirmDeleteDialog';
import { FeedbackMediaViewer } from '../../components/FeedbackMediaViewer';
import { FeedbackMediaUploader } from '../../components/FeedbackMediaUploader';
import { useNavigate, useParams } from "react-router-dom";

const AdminFeedbacksPage: React.FC = () => {
    const navigate = useNavigate();
    const { id } = useParams<{ id: string }>();
    const { isAuthenticated, role } = useAuth();
    const [feedbacks, setFeedbacks] = useState<FeedbackPagination>({
        data: [], total: 0, page: 1, totalPages: 1
    });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [searchText, setSearchText] = useState('');
    const [userName, setUserName] = useState('');

    const [deleteDialog, setDeleteDialog] = useState<{
        open: boolean;
        feedbackId: number | null;
        itemName: string;
    }>({
        open: false,
        feedbackId: null,
        itemName: ''
    });

    const [editDialog, setEditDialog] = useState<{
        open: boolean;
        feedback: Feedback | null;
    }>({
        open: false,
        feedback: null
    });

    const searchTimerRef = useRef<NodeJS.Timeout | null>(null);
    const userNameTimerRef = useRef<NodeJS.Timeout | null>(null);

    const loadFeedbacks = async (page: number = 1) => {
        setLoading(true);
        setError('');
        try {
            const data = await fetchFeedbacks(Number(id), page, 10, searchText, userName);
            setFeedbacks(data);
        } catch (err) {
            setError('Не удалось загрузить отзывы');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (role === 'administrator') {
            loadFeedbacks();
        }
    }, [role]);

    const handleSearchTextChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value;
        setSearchText(value);

        if (searchTimerRef.current) {
            clearTimeout(searchTimerRef.current);
        }

        searchTimerRef.current = setTimeout(() => {
            loadFeedbacks(1);
        }, 500);
    };

    const handleUserNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value;
        setUserName(value);

        if (userNameTimerRef.current) {
            clearTimeout(userNameTimerRef.current);
        }

        userNameTimerRef.current = setTimeout(() => {
            loadFeedbacks(1);
        }, 500);
    };

    useEffect(() => {
        return () => {
            if (searchTimerRef.current) {
                clearTimeout(searchTimerRef.current);
            }
            if (userNameTimerRef.current) {
                clearTimeout(userNameTimerRef.current);
            }
        };
    }, []);

    const handlePageChange = (e: React.ChangeEvent<unknown>, page: number) => {
        loadFeedbacks(page);
    };

    const handleOpenDeleteDialog = (feedback: Feedback) => {
        setDeleteDialog({
            open: true,
            feedbackId: feedback.id,
            itemName: `отзыв от ${feedback.name}`
        });
    };

    const handleCloseDeleteDialog = async (confirm: boolean) => {
        if (confirm && deleteDialog.feedbackId) {
            try {
                await deleteFeedback(deleteDialog.feedbackId);
                setSuccess('Отзыв успешно удален!');
                loadFeedbacks(feedbacks.page);
                setTimeout(() => setSuccess(''), 3000);
            } catch (err) {
                setError('Не удалось удалить отзыв');
            }
        }
        setDeleteDialog({ open: false, feedbackId: null, itemName: '' });
    };

    const handleOpenEditDialog = (feedback: Feedback) => {
        setEditDialog({
            open: true,
            feedback
        });
    };

    const handleCloseEditDialog = () => {
        setEditDialog({ open: false, feedback: null });
    };

    const handleUpdateFeedback = async (
        feedbackId: number,
        formData: FormData
    ) => {
        try {
            await updateFeedbackWithMedia(feedbackId, formData);
            setSuccess('Отзыв успешно обновлен!');
            loadFeedbacks(feedbacks.page);
            handleCloseEditDialog();
            setTimeout(() => setSuccess(''), 3000);
        } catch (err: any) {
            setError(err.response?.data?.message || 'Не удалось обновить отзыв');
        }
    };

    const handleBack = () => {
        navigate(`/admin/coworkings`);
    };

    if (!isAuthenticated || role !== 'administrator') {
        return (
            <Container maxWidth="lg" sx={{ mt: 4 }}>
                <Alert severity="error" sx={{ borderRadius: 2 }}>
                    Доступ запрещен. Требуются права администратора.
                </Alert>
            </Container>
        );
    }

    return (
        <Container maxWidth="lg" sx={{ py: 4 }}>
            {/* Заголовок и кнопки */}
            <Fade in={true} timeout={800}>
                <Box sx={{ mb: 4 }}>
                    <Button
                        startIcon={<ArrowBack />}
                        onClick={handleBack}
                        variant="outlined"
                        sx={{
                            mb: 3,
                            borderRadius: 2,
                            textTransform: 'none',
                            fontWeight: 600
                        }}
                    >
                        Назад к коворкингам
                    </Button>

                    <Box sx={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: 2
                    }}>
                        <Box>
                            <Typography
                                variant="h3"
                                fontWeight={700}
                                sx={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 2,
                                    color: 'primary.main'
                                }}
                            >
                                <RateReview sx={{ fontSize: 40 }} />
                                Управление отзывами
                            </Typography>
                            <Typography variant="h6" color="text.secondary" sx={{ mt: 1 }}>
                                Модерация отзывов пользователей
                            </Typography>
                        </Box>
                    </Box>

                    {/* Статистика */}
                    <Fade in={!loading} timeout={1200}>
                        <Box sx={{ display: 'flex', gap: 2, mt: 3, flexWrap: 'wrap' }}>
                            <Chip
                                label={`Всего отзывов: ${feedbacks.total}`}
                                variant="outlined"
                                color="primary"
                                sx={{ px: 2, py: 1, fontSize: '0.9rem' }}
                            />
                        </Box>
                    </Fade>
                </Box>
            </Fade>

            {/* Уведомления */}
            <Box sx={{ mb: 3 }}>
                {error && (
                    <Fade in={!!error}>
                        <Alert severity="error" sx={{ borderRadius: 2 }}>
                            {error}
                        </Alert>
                    </Fade>
                )}
                {success && (
                    <Fade in={!!success}>
                        <Alert severity="success" sx={{ borderRadius: 2 }}>
                            {success}
                        </Alert>
                    </Fade>
                )}
            </Box>

            {/* Поиск и фильтры */}
            <Fade in={true} timeout={1000}>
                <Card sx={{
                    mb: 4,
                    p: 3,
                    borderRadius: 3,
                    boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
                    background: 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)'
                }}>
                    <CardContent>
                        <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Search />
                            Поиск и фильтрация
                        </Typography>
                        <Stack spacing={3}>
                            <TextField
                                label="Поиск по тексту отзыва"
                                value={searchText}
                                onChange={handleSearchTextChange}
                                fullWidth
                                placeholder="Начните вводить текст для поиска..."
                                InputProps={{
                                    sx: { borderRadius: 2 }
                                }}
                            />
                            <TextField
                                label="Поиск по имени пользователя"
                                value={userName}
                                onChange={handleUserNameChange}
                                fullWidth
                                placeholder="Введите имя пользователя..."
                                InputProps={{
                                    sx: { borderRadius: 2 }
                                }}
                            />
                        </Stack>
                    </CardContent>
                </Card>
            </Fade>

            {/* Список отзывов */}
            {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', mt: 8 }}>
                    <Zoom in={true}>
                        <Box sx={{ textAlign: 'center' }}>
                            <CircularProgress size={60} thickness={4} />
                            <Typography variant="h6" sx={{ mt: 2, color: 'text.secondary' }}>
                                Загрузка отзывов...
                            </Typography>
                        </Box>
                    </Zoom>
                </Box>
            ) : (
                <>
                    {feedbacks.data.length === 0 ? (
                        <Fade in={true}>
                            <Paper
                                sx={{
                                    p: 8,
                                    textAlign: 'center',
                                    borderRadius: 4,
                                    background: 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)'
                                }}
                            >
                                <RateReview sx={{ fontSize: 80, color: 'text.secondary', mb: 2 }} />
                                <Typography variant="h5" color="text.secondary" gutterBottom>
                                    Отзывы не найдены
                                </Typography>
                                <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
                                    {searchText || userName ? 'Попробуйте изменить параметры поиска' : 'Для этого коворкинга пока нет отзывов'}
                                </Typography>
                            </Paper>
                        </Fade>
                    ) : (
                        <>
                            <Stack spacing={3}>
                                {feedbacks.data.map((feedback, index) => (
                                    <Zoom
                                        key={feedback.id}
                                        in={true}
                                        style={{ transitionDelay: `${index * 100}ms` }}
                                    >
                                        <Card
                                            sx={{
                                                borderRadius: 3,
                                                boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
                                                transition: 'all 0.3s ease',
                                                '&:hover': {
                                                    transform: 'translateY(-4px)',
                                                    boxShadow: '0 8px 30px rgba(0,0,0,0.12)',
                                                }
                                            }}
                                        >
                                            <CardContent sx={{ p: 3 }}>
                                                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                                    <Box sx={{ flex: 1 }}>
                                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
                                                            <Box
                                                                sx={{
                                                                    backgroundColor: 'primary.main',
                                                                    borderRadius: '50%',
                                                                    p: 1,
                                                                    display: 'flex',
                                                                    alignItems: 'center',
                                                                    justifyContent: 'center'
                                                                }}
                                                            >
                                                                <Person sx={{ fontSize: 20, color: 'white' }} />
                                                            </Box>
                                                            <Box>
                                                                <Typography variant="h6" fontWeight={600}>
                                                                    {feedback.name}
                                                                </Typography>
                                                                <Typography variant="body2" color="text.secondary">
                                                                    {new Date(feedback.dateOfFeedback).toLocaleDateString('ru-RU', {
                                                                        year: 'numeric',
                                                                        month: 'long',
                                                                        day: 'numeric',
                                                                        hour: '2-digit',
                                                                        minute: '2-digit'
                                                                    })}
                                                                </Typography>
                                                            </Box>
                                                        </Box>

                                                        <Rating
                                                            value={feedback.rating}
                                                            readOnly
                                                            sx={{ mb: 2 }}
                                                        />

                                                        <Typography
                                                            variant="body1"
                                                            sx={{
                                                                mt: 1,
                                                                mb: 1,
                                                                lineHeight: 1.6,
                                                                p: 2,
                                                                backgroundColor: 'grey.50',
                                                                borderRadius: 2
                                                            }}
                                                        >
                                                            {feedback.feedbackText}
                                                        </Typography>

                                                        {/* Медиа отзыва */}
                                                        {feedback.media && feedback.media.length > 0 && (
                                                            <Box sx={{ mt: 2 }}>
                                                                <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                                                                    Прикрепленные медиа:
                                                                </Typography>
                                                                <FeedbackMediaViewer
                                                                    media={feedback.media}
                                                                    maxDisplay={3}
                                                                />
                                                            </Box>
                                                        )}
                                                    </Box>
                                                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                                                        <IconButton
                                                            onClick={() => handleOpenEditDialog(feedback)}
                                                            color="primary"
                                                            sx={{
                                                                backgroundColor: 'primary.light',
                                                                color: 'white',
                                                                '&:hover': {
                                                                    backgroundColor: 'primary.main',
                                                                    transform: 'scale(1.1)'
                                                                },
                                                                transition: 'all 0.2s ease'
                                                            }}
                                                        >
                                                            <Edit />
                                                        </IconButton>
                                                        <IconButton
                                                            onClick={() => handleOpenDeleteDialog(feedback)}
                                                            color="error"
                                                            sx={{
                                                                backgroundColor: 'error.light',
                                                                color: 'white',
                                                                '&:hover': {
                                                                    backgroundColor: 'error.main',
                                                                    transform: 'scale(1.1)'
                                                                },
                                                                transition: 'all 0.2s ease'
                                                            }}
                                                        >
                                                            <Delete />
                                                        </IconButton>
                                                    </Box>
                                                </Box>
                                            </CardContent>
                                        </Card>
                                    </Zoom>
                                ))}
                            </Stack>

                            {feedbacks.totalPages > 1 && (
                                <Fade in={true}>
                                    <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
                                        <Pagination
                                            count={feedbacks.totalPages}
                                            page={feedbacks.page}
                                            onChange={handlePageChange}
                                            color="primary"
                                            size="large"
                                            sx={{
                                                '& .MuiPaginationItem-root': {
                                                    borderRadius: 2,
                                                    fontWeight: 600
                                                }
                                            }}
                                        />
                                    </Box>
                                </Fade>
                            )}
                        </>
                    )}
                </>
            )}

            {/* Диалог удаления */}
            <ConfirmDeleteDialog
                open={deleteDialog.open}
                itemName={deleteDialog.itemName}
                onClose={handleCloseDeleteDialog}
            />

            {/* Диалог редактирования с медиа */}
            {editDialog.feedback && (
                <EditFeedbackDialog
                    open={editDialog.open}
                    feedback={editDialog.feedback}
                    onClose={handleCloseEditDialog}
                    onSave={handleUpdateFeedback}
                />
            )}
        </Container>
    );
};

// Новый компонент диалога редактирования с поддержкой медиа
interface EditFeedbackDialogProps {
    open: boolean;
    feedback: Feedback;
    onClose: () => void;
    onSave: (feedbackId: number, formData: FormData) => void;
}

const EditFeedbackDialog: React.FC<EditFeedbackDialogProps> = ({
                                                                   open,
                                                                   feedback,
                                                                   onClose,
                                                                   onSave
                                                               }) => {
    const [feedbackText, setFeedbackText] = useState(feedback.feedbackText);
    const [rating, setRating] = useState(feedback.rating);
    const [photos, setPhotos] = useState<File[]>([]);
    const [video, setVideo] = useState<File | null>(null);
    const [deletedMediaIds, setDeletedMediaIds] = useState<number[]>([]);
    const [error, setError] = useState('');

    const handleMediaChange = (
        newPhotos: File[],
        newVideo?: File,
        newDeletedMediaIds?: number[]
    ) => {
        setPhotos(newPhotos);
        setVideo(newVideo || null);
        if (newDeletedMediaIds) {
            setDeletedMediaIds(newDeletedMediaIds);
        }
    };

    const handleSubmit = () => {
        if (!feedbackText.trim() || !rating) {
            setError('Заполните текст отзыва и оценку');
            return;
        }

        const formData = new FormData();
        formData.append('feedbackText', feedbackText);
        formData.append('rating', rating.toString());

        // Добавляем новые фото
        photos.forEach(photo => {
            formData.append('photos', photo);
        });

        // Добавляем новое видео
        if (video) {
            formData.append('video', video);
        }

        // Добавляем удаленные медиа
        if (deletedMediaIds.length > 0) {
            formData.append('deletedMediaIds', JSON.stringify(deletedMediaIds));
        }

        onSave(feedback.id, formData);
    };

    const handleReset = () => {
        setFeedbackText(feedback.feedbackText);
        setRating(feedback.rating);
        setPhotos([]);
        setVideo(null);
        setDeletedMediaIds([]);
        setError('');
    };

    return (
        <Dialog
            open={open}
            onClose={onClose}
            maxWidth="md"
            fullWidth
            PaperProps={{
                sx: { borderRadius: 3 }
            }}
        >
            <DialogTitle sx={{
                backgroundColor: 'primary.main',
                color: 'white',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
            }}>
                <Typography variant="h6">Редактирование отзыва</Typography>
                <IconButton onClick={onClose} sx={{ color: 'white' }}>
                    <Close />
                </IconButton>
            </DialogTitle>

            <DialogContent sx={{ mt: 2 }}>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3, pt: 2 }}>
                    <TextField
                        label="Текст отзыва"
                        multiline
                        rows={4}
                        value={feedbackText}
                        onChange={(e) => setFeedbackText(e.target.value)}
                        fullWidth
                        variant="outlined"
                        error={!!error && !feedbackText.trim()}
                    />

                    <Box>
                        <Typography variant="subtitle1" gutterBottom>
                            Оценка
                        </Typography>
                        <Rating
                            value={rating}
                            onChange={(_, newValue) => setRating(newValue || 0)}
                            precision={0.5}
                            size="large"
                        />
                    </Box>

                    {/* Компонент для управления медиа */}
                    <FeedbackMediaUploader
                        existingMedia={feedback.media}
                        onMediaChange={handleMediaChange}
                        maxPhotos={5}
                    />

                    {error && (
                        <Alert severity="error" sx={{ borderRadius: 2 }}>
                            {error}
                        </Alert>
                    )}
                </Box>
            </DialogContent>

            <DialogActions sx={{ p: 3, pt: 0 }}>
                <Button
                    onClick={handleReset}
                    variant="outlined"
                    sx={{ borderRadius: 2 }}
                >
                    Сбросить
                </Button>
                <Button
                    onClick={onClose}
                    variant="outlined"
                    color="inherit"
                    sx={{ borderRadius: 2 }}
                >
                    Отмена
                </Button>
                <Button
                    onClick={handleSubmit}
                    variant="contained"
                    sx={{ borderRadius: 2 }}
                    disabled={!feedbackText.trim() || !rating}
                >
                    Сохранить изменения
                </Button>
            </DialogActions>
        </Dialog>
    );
};

export default AdminFeedbacksPage;