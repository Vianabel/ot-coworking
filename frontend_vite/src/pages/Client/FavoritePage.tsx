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
import { fetchUserFavoritesPaginated, fetchAllUserFavorites } from '../../api/favorite';
import { Coworking } from '../../types/coworking';

const FavoritePage: React.FC = () => {
    const [favorites, setFavorites] = useState<Coworking[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const navigate = useNavigate();
    const { isAuthenticated, logout } = useAuth();

    const [pagination, setPagination] = useState({
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 1
    });

    // Загрузка пагинированных данных
    const loadPaginatedFavorites = async (page: number = 1) => {
        setLoading(true);
        try {
            const { data, total, totalPages } = await fetchUserFavoritesPaginated(page, pagination.limit);
            const coworkings = data.map(fav => fav.Coworking!).filter(Boolean);
            setFavorites(coworkings);
            setPagination(prev => ({
                ...prev,
                page,
                total,
                totalPages
            }));
            setError('');
        } catch (e: any) {
            console.error(e);
            setError(e.message || 'Ошибка при загрузке избранных коворкингов');
            setFavorites([]);
        } finally {
            setLoading(false);
        }
    };

    // Поиск по всем избранным
    const handleSearch = useCallback(async () => {
        if (!searchTerm.trim()) {
            loadPaginatedFavorites(1);
            return;
        }

        setLoading(true);
        try {
            const allFavorites = await fetchAllUserFavorites();
            const coworkings = allFavorites.map(fav => fav.Coworking!).filter(Boolean);
            const filtered = coworkings.filter(cw =>
                cw.name.toLowerCase().includes(searchTerm.toLowerCase())
            );

            setFavorites(filtered.slice(0, pagination.limit));
            setPagination(prev => ({
                ...prev,
                page: 1,
                total: filtered.length,
                totalPages: Math.ceil(filtered.length / prev.limit)
            }));
            setError('');
        } catch (e: any) {
            console.error(e);
            setError(e.message || 'Ошибка при поиске избранных коворкингов');
            setFavorites([]);
        } finally {
            setLoading(false);
        }
    }, [searchTerm, pagination.limit]);

    // Загрузка при изменении страницы (только если нет поиска)
    useEffect(() => {
        if (!searchTerm) {
            loadPaginatedFavorites(pagination.page);
        }
    }, [pagination.page]);

    // Обработка поиска с дебаунсом
    useEffect(() => {
        const timer = setTimeout(() => {
            if (searchTerm) {
                handleSearch();
            } else {
                loadPaginatedFavorites(1);
            }
        }, 500);

        return () => clearTimeout(timer);
    }, [searchTerm]);

    const handleProfile = () => {
        navigate('/profiles');
    };

    const handleRentals = () => {
        navigate('/rentals');
    };

    const handleCoworkings = () => {
        navigate('/coworkings');
    };

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    if (!isAuthenticated) {
        return (
            <Container sx={{ mt: 4, textAlign: 'center' }}>
                <Typography variant="h5">
                    Пожалуйста, войдите в систему чтобы просмотреть избранное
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
                                    <CoworkingCard key={cw.id} coworking={cw} />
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