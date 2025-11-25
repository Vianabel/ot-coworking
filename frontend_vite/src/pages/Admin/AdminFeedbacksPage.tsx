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
    CardContent, Button,
} from '@mui/material';
import { Edit, Delete } from '@mui/icons-material';
import { fetchFeedbacks, updateFeedback, deleteFeedback } from '../../api/feedback';
import { Feedback, FeedbackPagination } from '../../types/feedback';
import { useAuth } from '../../auth/AuthContext';
import ConfirmDeleteDialog from '../../components/ConfirmDeleteDialog';
import FeedbackForm from './FeedbackForm';
import {useNavigate, useParams} from "react-router-dom";

const AdminFeedbacksPage: React.FC = () => {
    const navigate = useNavigate();
    const { id } = useParams<{ id: string }>();
    const { isAuthenticated, role } = useAuth();
    const [feedbacks, setFeedbacks] = useState<FeedbackPagination>({
        data: [], total: 0, page: 1, totalPages: 1
    });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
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

    // Refs для таймеров
    const searchTimerRef = useRef<NodeJS.Timeout | null>(null);
    const userNameTimerRef = useRef<NodeJS.Timeout | null>(null);

    const loadFeedbacks = async (page: number = 1) => {
        setLoading(true);
        try {
            const data = await fetchFeedbacks(Number(id), page, 10, searchText, userName);
            setFeedbacks(data);
            setError('');
        } catch (err) {
            setError(`Не удалось загрузить отзывы, ${id}`);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (role === 'administrator') {
            loadFeedbacks();
        }
    }, [role]);

    // Функция для обработки изменения поиска по тексту отзыва
    const handleSearchTextChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value;
        setSearchText(value);

        // Очищаем предыдущий таймер
        if (searchTimerRef.current) {
            clearTimeout(searchTimerRef.current);
        }

        // Устанавливаем новый таймер
        searchTimerRef.current = setTimeout(() => {
            loadFeedbacks(1);
        }, 500);
    };

    // Функция для обработки изменения поиска по имени пользователя
    const handleUserNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value;
        setUserName(value);

        // Очищаем предыдущий таймер
        if (userNameTimerRef.current) {
            clearTimeout(userNameTimerRef.current);
        }

        // Устанавливаем новый таймер
        userNameTimerRef.current = setTimeout(() => {
            loadFeedbacks(1);
        }, 500);
    };

    // Очистка таймеров при размонтировании компонента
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
                loadFeedbacks(feedbacks.page);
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

    const handleUpdateFeedback = async (feedbackId: number, dto: { feedbackText: string; rating: number }) => {
        try {
            await updateFeedback(feedbackId, dto);
            loadFeedbacks(feedbacks.page);
            handleCloseEditDialog();
        } catch (err) {
            setError('Не удалось обновить отзыв');
        }
    };

    const handleBack = () => {
        navigate(`/admin/coworkings`);
    };

    if (!isAuthenticated || role !== 'administrator') {
        return (
            <Container maxWidth="lg" sx={{ mt: 4 }}>
                <Typography variant="h6" color="error">
                    Доступ запрещен. Требуются права администратора.
                </Typography>
            </Container>
        );
    }

    return (
        <Container maxWidth="lg" sx={{ py: 4 }}>
            <Button
                variant="contained"
                color="primary"
                onClick={handleBack}
                sx={{
                    mb: 2,
                    backgroundColor: '#6c757d',
                    '&:hover': { backgroundColor: '#5a6268' }
                }}
            >
                Вернуться назад
            </Button>
            <Typography variant="h4" gutterBottom sx={{ mb: 4 }}>
                Управление отзывами
            </Typography>

            {/* Поиск и фильтры */}
            <Card sx={{ mb: 3, p: 2 }}>
                <CardContent>
                    <Stack spacing={2}>
                        <TextField
                            label="Поиск по тексту отзыва"
                            value={searchText}
                            onChange={handleSearchTextChange}
                            fullWidth
                            placeholder="Начните вводить текст для поиска..."
                        />
                        <TextField
                            label="Поиск по имени пользователя"
                            value={userName}
                            onChange={handleUserNameChange}
                            fullWidth
                            placeholder="Введите имя пользователя..."
                        />
                    </Stack>
                </CardContent>
            </Card>

            {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

            {loading ? (
                <Typography align="center">Загрузка отзывов...</Typography>
            ) : (
                <>
                    <Typography variant="h6" gutterBottom>
                        Найдено отзывов: {feedbacks.total}
                    </Typography>

                    <Stack spacing={2}>
                        {feedbacks.data.map((feedback) => (
                            <Card key={feedback.id} variant="outlined">
                                <CardContent>
                                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                        <Box sx={{ flex: 1 }}>
                                            <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                                                Пользователь: {feedback.name}
                                            </Typography>
                                            <Rating value={feedback.rating} readOnly />
                                            <Typography variant="body1" sx={{ mt: 1, mb: 1 }}>
                                                {feedback.feedbackText}
                                            </Typography>
                                            <Typography variant="caption" color="text.secondary">
                                                {new Date(feedback.dateOfFeedback).toLocaleDateString('ru-RU')}
                                            </Typography>
                                        </Box>
                                        <Box>
                                            <IconButton
                                                onClick={() => handleOpenEditDialog(feedback)}
                                                color="primary"
                                            >
                                                <Edit />
                                            </IconButton>
                                            <IconButton
                                                onClick={() => handleOpenDeleteDialog(feedback)}
                                                color="error"
                                            >
                                                <Delete />
                                            </IconButton>
                                        </Box>
                                    </Box>
                                </CardContent>
                            </Card>
                        ))}
                    </Stack>

                    {feedbacks.totalPages > 1 && (
                        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 3 }}>
                            <Pagination
                                count={feedbacks.totalPages}
                                page={feedbacks.page}
                                onChange={handlePageChange}
                                color="primary"
                            />
                        </Box>
                    )}
                </>
            )}

            {/* Диалог удаления */}
            <ConfirmDeleteDialog
                open={deleteDialog.open}
                itemName={deleteDialog.itemName}
                onClose={handleCloseDeleteDialog}
            />

            {/* Диалог редактирования */}
            {editDialog.feedback && (
                <FeedbackForm
                    open={editDialog.open}
                    feedback={editDialog.feedback}
                    onClose={handleCloseEditDialog}
                    onSubmit={handleUpdateFeedback}
                />
            )}
        </Container>
    );
};

export default AdminFeedbacksPage;