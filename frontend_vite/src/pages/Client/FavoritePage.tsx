import React, { useEffect, useState } from 'react';
import {
    Container,
    Typography,
    Box,
    TextField,
    Stack,
    Button,
} from '@mui/material';
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../auth/AuthContext";
import CoworkingCard from '../../components/CoworkingCard';
import { fetchUserFavorites } from '../../api/favorite';
import { Coworking } from '../../types/coworking';

const FavoritePage: React.FC = () => {
    const [favorites, setFavorites] = useState<Coworking[]>([]);
    const [filteredFavorites, setFilteredFavorites] = useState<Coworking[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const navigate = useNavigate();
    const { isAuthenticated, logout } = useAuth();

    useEffect(() => {
        if (isAuthenticated) {
            loadFavorites();
        }
    }, [isAuthenticated]);

    useEffect(() => {
        if (searchTerm) {
            const filtered = favorites.filter(cw =>
                cw.name.toLowerCase().includes(searchTerm.toLowerCase())
            );
            setFilteredFavorites(filtered);
        } else {
            setFilteredFavorites(favorites);
        }
    }, [searchTerm, favorites]);

    const loadFavorites = async () => {
        setLoading(true);
        try {
            const favoriteData = await fetchUserFavorites();
            const coworkings = favoriteData.map(fav => fav.Coworking!).filter(Boolean);
            setFavorites(coworkings);
            setFilteredFavorites(coworkings);
            setError('');
        } catch (e: any) {
            console.error(e);
            setError(e.message || 'Ошибка при загрузке избранных коворкингов');
            setFavorites([]);
            setFilteredFavorites([]);
        } finally {
            setLoading(false);
        }
    };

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

            {/* Search Bar */}
            <Box sx={{ mb: 3, display: 'flex', justifyContent: 'center' }}>
                <TextField
                    label="Поиск по названию"
                    variant="outlined"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    sx={{ width: '100%', maxWidth: 400 }}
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

                    {filteredFavorites.length === 0 ? (
                        <Typography align="center">
                            {searchTerm ? 'По вашему запросу ничего не найдено' : 'У вас пока нет избранных коворкингов'}
                        </Typography>
                    ) : (
                        <Box
                            display="grid"
                            gridTemplateColumns="repeat(auto-fill, minmax(300px, 1fr))"
                            gap={2}
                        >
                            {filteredFavorites.map(cw => (
                                <CoworkingCard key={cw.id} coworking={cw} />
                            ))}
                        </Box>
                    )}
                </>
            )}
        </Container>
    );
};

export default FavoritePage;