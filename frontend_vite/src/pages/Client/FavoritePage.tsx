// FavoritePage.tsx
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
} from '@mui/material';
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../auth/AuthContext";
import CoworkingCard from '../../components/CoworkingCard';
import { fetchUserFavoritesPaginated } from '../../api/favorite';
import { Coworking } from '../../types/coworking';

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
        limit: 10,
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

    // Остальной код без изменений...
    const handleProfile = () => navigate('/profiles');
    const handleRentals = () => navigate('/rentals');
    const handleCoworkings = () => navigate('/coworkings');
    const handleLogout = () => {
        logout();
        navigate('/login');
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
        <Container sx={{ mt: 4 }}>
            <Box sx={{ display: 'flex', flexDirection: 'row', justifyContent: 'flex-end', gap: 2, mb: 3 }}>
                <Button variant="contained" sx={{ backgroundColor: '#c0c0c0', color: '#333' }} onClick={handleCoworkings}>
                    Коворкинги
                </Button>
                <Button variant="contained" sx={{ backgroundColor: '#c0c0c0', color: '#333' }} onClick={handleProfile}>
                    Профиль
                </Button>
                <Button variant="contained" sx={{ backgroundColor: '#c0c0c0', color: '#333' }} onClick={handleRentals}>
                    Аренды
                </Button>
                <Button
                    variant="contained"
                    sx={{ backgroundColor: '#ff8a8a', color: '#333' }}
                    onClick={handleLogout}
                >
                    Выйти с аккаунта
                </Button>
            </Box>

            <Typography variant="h4" align="center" gutterBottom>
                Избранные коворкинги
            </Typography>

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
                <Typography align="center">Загрузка избранных коворкингов...</Typography>
            ) : (
                <>
                    {error && (
                        <Typography color="error" align="center">
                            {error}
                        </Typography>
                    )}

                    {favorites.length === 0 ? (
                        <Typography align="center">
                            {searchTerm ? 'По вашему запросу ничего не найдено' : 'У вас пока нет избранных коворкингов'}
                        </Typography>
                    ) : (
                        <>
                            <Box
                                display="grid"
                                gridTemplateColumns="repeat(auto-fill, minmax(300px, 1fr))"
                                gap={2}
                            >
                                {favorites.map(cw => (
                                    <CoworkingCard
                                        key={cw.id}
                                        coworking={cw}
                                        isFavorite={true}
                                        onFavoriteChange={(isFavorite) => {
                                            if (!isFavorite) {
                                                // Удаляем из списка при снятии избранного
                                                setFavorites(prev => prev.filter(item => item.id !== cw.id));
                                            }
                                        }}
                                    />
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