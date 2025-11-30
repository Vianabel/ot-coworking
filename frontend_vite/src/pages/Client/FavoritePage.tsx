import React, { useEffect, useState, useCallback } from 'react';
import {
    Container,
    Typography,
    Box,
    TextField,
    Button,
    CircularProgress,
    Pagination,
    Stack,
    Fade,
    Zoom,
    Chip,
    Alert,
    Paper
} from '@mui/material';
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../auth/AuthContext";
import CoworkingCard from '../../components/CoworkingCard';
import { fetchUserFavoritesPaginated } from '../../api/favorite';
import { Coworking } from '../../types/coworking';
import FavoriteIcon from '@mui/icons-material/Favorite';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';

const FavoritePage: React.FC = () => {
    const [favorites, setFavorites] = useState<Coworking[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [searchTerm, setSearchTerm] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');

    const navigate = useNavigate();
    const { isAuthenticated, logout } = useAuth();

    const [pagination, setPagination] = useState({
        page: 1,
        limit: 6,
        total: 0,
        totalPages: 1
    });

    useEffect(() => {
        const timeout = setTimeout(() => {
            setDebouncedSearch(searchTerm.trim());
            setPagination(prev => ({ ...prev, page: 1 }));
        }, 500);

        return () => clearTimeout(timeout);
    }, [searchTerm]);

    const loadFavorites = async (page: number, search: string) => {
        setLoading(true);

        try {
            const result = await fetchUserFavoritesPaginated(
                page,
                pagination.limit,
                search
            );

            // ДЕБАГ: выводим результат для диагностики
            console.log('API Response:', result);

            // Если структура изменилась в репозитории, используем новый формат
            let coworkings;
            if (result.data && Array.isArray(result.data)) {
                // Проверяем структуру данных
                if (result.data[0] && result.data[0].Coworking) {
                    // Старая структура: { data: [{ Coworking: {...} }] }
                    coworkings = result.data.map((f: any) => f.Coworking).filter(Boolean);
                } else {
                    // Новая структура: { data: [Coworking, Coworking] }
                    coworkings = result.data;
                }
            } else {
                coworkings = [];
            }

            console.log('Processed coworkings:', coworkings);
            setFavorites(coworkings);

            setPagination(prev => ({
                ...prev,
                page,
                total: result.total || 0,
                totalPages: result.totalPages || 1
            }));

            setError('');
        } catch (e: any) {
            console.error('Error loading favorites:', e);
            setError(e.message || 'Ошибка при загрузке избранных коворкингов');
            setFavorites([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadFavorites(pagination.page, debouncedSearch);
    }, [pagination.page, debouncedSearch]);

    const handleBack = () => {
        navigate('/coworkings');
    };

    if (!isAuthenticated) {
        return (
            <Container sx={{ mt: 4, textAlign: 'center' }}>
                <Typography variant="h5">
                    Пожалуйста, войдите в аккаунт чтобы просмотреть избранное
                </Typography>
            </Container>
        );
    }

    return (
        <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
            {/* Заголовок и кнопка назад */}
            <Fade in={true} timeout={800}>
                <Box sx={{ mb: 4 }}>
                    <Button
                        startIcon={<ArrowBackIcon />}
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
                        <Box sx={{ flex: 1 }}>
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
                                <FavoriteIcon sx={{ fontSize: 40 }} />
                                Избранные коворкинги
                            </Typography>

                            <Box sx={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 2,
                                mt: 1,
                                flexWrap: 'wrap'
                            }}>
                                <Typography variant="h6" color="text.secondary">
                                    Ваши сохраненные места для работы и отдыха
                                </Typography>

                                <Fade in={!loading} timeout={1200}>
                                    <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                                        <Chip
                                            label={`Найдено коворкингов: ${pagination.total}`}
                                            variant="outlined"
                                            color="primary"
                                            sx={{ px: 2, py: 1, fontSize: '0.9rem' }}
                                        />
                                        {debouncedSearch && (
                                            <Chip
                                                label={`Поиск: "${debouncedSearch}"`}
                                                variant="outlined"
                                                color="secondary"
                                                sx={{ px: 2, py: 1, fontSize: '0.9rem' }}
                                            />
                                        )}
                                    </Box>
                                </Fade>
                            </Box>
                        </Box>
                    </Box>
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
            </Box>

            {/* Строка поиска */}
            <Box sx={{ mb: 3, display: 'flex', justifyContent: 'center' }}>
                <TextField
                    fullWidth
                    label="Поиск по названию"
                    variant="outlined"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    sx={{ maxWidth: 400 }}
                    InputProps={{
                        endAdornment: loading && <CircularProgress size={20} />
                    }}
                />
            </Box>

            {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', mt: 8 }}>
                    <Zoom in={true}>
                        <Box sx={{ textAlign: 'center' }}>
                            <CircularProgress size={60} thickness={4} />
                            <Typography variant="h6" sx={{ mt: 2, color: 'text.secondary' }}>
                                Загрузка избранных...
                            </Typography>
                        </Box>
                    </Zoom>
                </Box>
            ) : (
                <>
                    {error && (
                        <Typography color="error" align="center">
                            {error}
                        </Typography>
                    )}

                    {favorites.length === 0 ? (
                        <Fade in={true}>
                            <Paper
                                sx={{
                                    p: 8,
                                    textAlign: 'center',
                                    borderRadius: 4,
                                    background: 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)'
                                }}
                            >
                                <FavoriteIcon sx={{ fontSize: 80, color: 'text.secondary', mb: 2 }} />
                                <Typography variant="h5" color="text.secondary" gutterBottom>
                                    {debouncedSearch ? 'По вашему запросу ничего не найдено' : 'У вас пока нет избранных коворкингов'}
                                </Typography>
                                <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
                                    {debouncedSearch ? 'Попробуйте изменить поисковый запрос' : 'Добавляйте коворкинги в избранное для быстрого доступа'}
                                </Typography>
                                {!debouncedSearch && (
                                    <Button
                                        variant="contained"
                                        onClick={handleBack}
                                        size="large"
                                    >
                                        Найти коворкинги
                                    </Button>
                                )}
                            </Paper>
                        </Fade>
                    ) : (
                        <>
                            <Box
                                display="grid"
                                gridTemplateColumns="repeat(auto-fill, minmax(300px, 1fr))"
                                gap={2}
                            >
                                {favorites.map((cw, index) => (
                                    <Zoom
                                        key={cw.id}
                                        in={true}
                                        style={{ transitionDelay: `${index * 100}ms` }}
                                    >
                                        <Box>
                                            <CoworkingCard
                                                coworking={cw}
                                                isFavorite={true}
                                                onFavoriteChange={(isFavorite) => {
                                                    if (!isFavorite) {
                                                        // Удаляем из списка при снятии избранного
                                                        setFavorites(prev => prev.filter(item => item.id !== cw.id));
                                                    }
                                                }}
                                            />
                                        </Box>
                                    </Zoom>
                                ))}
                            </Box>

                            {/* Пагинация */}
                            {pagination.totalPages > 1 && (
                                <Box sx={{ display: 'flex', justifyContent: 'center', mt: 3 }}>
                                    <Stack spacing={2} alignItems="center">
                                        <Pagination
                                            count={pagination.totalPages}
                                            page={pagination.page}
                                            onChange={(e, page) => setPagination(prev => ({ ...prev, page }))}
                                            color="primary"
                                            showFirstButton
                                            showLastButton
                                        />
                                        <Typography>
                                            Страница {pagination.page} из {pagination.totalPages}
                                        </Typography>
                                    </Stack>
                                </Box>
                            )}
                        </>
                    )}
                </>
            )}
        </Container>
    );
};

export default FavoritePage;