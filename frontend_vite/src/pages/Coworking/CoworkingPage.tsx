// CoworkingPage.tsx
import React, { useEffect, useState } from 'react';
import {
    Container,
    Typography,
    Pagination,
    Stack,
    Box, Button,
    Fade,
    Zoom,
    Chip,
    Alert
} from '@mui/material';
import CoworkingCard from '../../components/CoworkingCard';
import FilterSidebar from '../../components/FilterSidebar';
import { fetchFilteredCoworkings } from '../../api/coworking';
import { fetchCategories } from '../../api/category';
import {fetchCitiesForFilter} from '../../api/location';
import { fetchFacilityTypes } from '../../api/facilityType';
import { Coworking } from '../../types/coworking';
import { Category } from '../../types/category';
import { Location } from '../../types/location';
import { FacilityType } from '../../types/facilityType';
import SortSelect from '../../components/SortSelect';
import { useNavigate } from "react-router-dom";
import {useAuth} from "../../auth/AuthContext";
import MapModal from '../../components/MapModal';
import {CompareToggleBtn} from "../../components/CompareToggleBtn";
import {
    Person,
    ShoppingBag,
    Favorite,
    Login,
    Logout,
    Map,
    Workspaces
} from '@mui/icons-material';

const UserCoworkingPage: React.FC = () => {
    const [coworkings, setCoworkings] = useState<Coworking[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const [sortOption, setSortOption] = useState<string>('');
    const navigate = useNavigate();
    const [mapOpen, setMapOpen] = useState(false);

    // Filters data
    const [categories, setCategories] = useState<Category[]>([]);
    const [locations, setLocations] = useState<Location[]>([]);
    const [facilityTypes, setFacilityTypes] = useState<FacilityType[]>([]);
    const [activeFilters, setActiveFilters] = useState<any>({});
    const { isAuthenticated, logout } = useAuth();

    // Pagination state
    const [pagination, setPagination] = useState({
        page: 1,
        limit: 12,
        total: 0,
        totalPages: 1,
    });

    // Load filter options
    useEffect(() => {
        (async () => {
            try {
                const [cats, locs, facs] = await Promise.all([
                    fetchCategories(),
                    fetchCitiesForFilter(),
                    fetchFacilityTypes(),
                ]);
                setCategories(cats);
                setLocations(locs);
                setFacilityTypes(facs);
            } catch (e) {
                console.error('Ошибка загрузки фильтров:', e);
            }
        })();
    }, []);

    // Load filtered & paginated data
    const loadData = async (page = 1, filters: any = {}) => {
        setLoading(true);
        try {
            const params = {
                ...filters,
                search: searchTerm,
                sort: sortOption,
                take: 1,
            };
            const { data, total, totalPages } = await fetchFilteredCoworkings(
                params,
                page,
                pagination.limit
            );
            setCoworkings(data);
            setPagination(prev => ({ ...prev, page, total, totalPages }));
            setError('');
        } catch (e: any) {
            console.error(e);
            setError(e.message || 'Ошибка при загрузке коворкингов');
            setCoworkings([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData(pagination.page, activeFilters);
    }, [pagination.page]);

    useEffect(() => {
        setPagination(prev => ({ ...prev, page: 1 }));
        loadData(1, activeFilters);
    }, [activeFilters, searchTerm, sortOption]);

    const handleFilterChange = (filters: any) => {
        setActiveFilters(filters);
        setPagination(prev => ({ ...prev, page: 1 }));
    };

    const handleResetFilters = () => {
        setActiveFilters({});
        setPagination(prev => ({ ...prev, page: 1 }));
    };

    const handleProfile = () => {
        navigate(`/profiles`);
    };

    const handleRentals = () => {
        navigate(`/rentals`);
    };

    const handleLogout = () => {
        logout();
        navigate(`/login`);
    }

    const handleFavorites = () => {
        navigate('/favorites');
    };

    const handleLogin = () => {
        navigate('/login');
    };

    return (
        <Container sx={{ mt: 4, mb: 4 }}>
            {/* Красивая верхняя часть с анимациями */}
            <Fade in={true} timeout={800}>
                <Box sx={{ mb: 4 }}>
                    <Box sx={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: 2,
                        mb: 3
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
                                <Workspaces sx={{ fontSize: 40 }} />
                                Найди коворкинг
                            </Typography>
                            <Typography variant="h6" color="text.secondary" sx={{ mt: 1 }}>
                                Откройте для себя лучшие рабочие пространства города
                            </Typography>
                        </Box>

                        <Zoom in={true} timeout={1000}>
                            <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                                <Button
                                    startIcon={<Person />}
                                    onClick={handleProfile}
                                    variant="outlined"
                                    sx={{
                                        borderRadius: 3,
                                        textTransform: 'none',
                                        fontWeight: 600
                                    }}
                                >
                                    Профиль
                                </Button>

                                <Button
                                    startIcon={<ShoppingBag />}
                                    onClick={handleRentals}
                                    variant="outlined"
                                    sx={{
                                        borderRadius: 3,
                                        textTransform: 'none',
                                        fontWeight: 600
                                    }}
                                >
                                    Аренды
                                </Button>

                                <Button
                                    startIcon={<Favorite />}
                                    onClick={handleFavorites}
                                    variant="outlined"
                                    sx={{
                                        borderRadius: 3,
                                        textTransform: 'none',
                                        fontWeight: 600
                                    }}
                                >
                                    Избранное
                                </Button>

                                {isAuthenticated ? (
                                    <Button
                                        startIcon={<Logout />}
                                        onClick={handleLogout}
                                        variant="contained"
                                        color="error"
                                        sx={{
                                            borderRadius: 3,
                                            textTransform: 'none',
                                            fontWeight: 600
                                        }}
                                    >
                                        Выйти
                                    </Button>
                                ) : (
                                    <Button
                                        startIcon={<Login />}
                                        onClick={handleLogin}
                                        variant="contained"
                                        color="success"
                                        sx={{
                                            borderRadius: 3,
                                            textTransform: 'none',
                                            fontWeight: 600
                                        }}
                                    >
                                        Войти
                                    </Button>
                                )}
                            </Box>
                        </Zoom>
                    </Box>

                    {/* Статистика */}
                    <Fade in={!loading} timeout={1200}>
                        <Box sx={{ display: 'flex', gap: 2, mt: 3, flexWrap: 'wrap' }}>
                            <Chip
                                label={`Найдено коворкингов: ${pagination.total}`}
                                variant="outlined"
                                color="primary"
                                sx={{ px: 2, py: 1, fontSize: '0.9rem' }}
                            />
                            <Chip
                                label={`Страница: ${pagination.page} из ${pagination.totalPages}`}
                                variant="outlined"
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
            </Box>

            {/* Кнопка карты с анимацией */}
            <Zoom in={true}>
                <Button
                    variant="contained"
                    startIcon={<Map />}
                    onClick={() => setMapOpen(true)}
                    sx={{
                        mb: 3,
                        borderRadius: 3,
                        px: 4,
                        py: 1.5,
                        textTransform: 'none',
                        fontWeight: 600,
                        fontSize: '1.1rem',
                        boxShadow: 3,
                        '&:hover': {
                            boxShadow: 6,
                            transform: 'translateY(-2px)',
                            transition: 'all 0.3s ease'
                        }
                    }}
                >
                    Показать на карте
                </Button>
            </Zoom>

            {/* Фиксированная кнопка сравнения */}
            <Fade in={true}>
                <Box sx={{
                    position: 'fixed',
                    bottom: 24,
                    right: 24,
                    zIndex: 1000
                }}>
                    <CompareToggleBtn />
                </Box>
            </Fade>

            {/* Остальная часть без изменений */}
            <Box display="flex" gap={4}>
                <Box width="30%">
                    <FilterSidebar
                        categories={categories}
                        locations={locations}
                        facilityTypes={facilityTypes}
                        onFilterChange={handleFilterChange}
                        onReset={handleResetFilters}
                    />
                </Box>

                <Box flex={1}>
                    <Box display="flex" justifyContent="flex-end" mb={2} width={250} sx={{ position: 'relative', left: '20px' }}>
                        <SortSelect value={sortOption} onChange={setSortOption} />
                    </Box>

                    {loading ? (
                        <Typography align="center">Загрузка коворкингов...</Typography>
                    ) : (
                        <>
                            {error && (
                                <Typography color="error" align="center">
                                    {error}
                                </Typography>
                            )}

                            <Box
                                display="grid"
                                gridTemplateColumns="repeat(auto-fill, minmax(300px, 1fr))"
                                gap={2}
                            >
                                {coworkings.map(cw => (
                                    <CoworkingCard key={cw.id} coworking={cw} />
                                ))}
                            </Box>

                            {pagination.totalPages > 1 && (
                                <Box sx={{ display: 'flex', justifyContent: 'center', mt: 3 }}>
                                    <Stack spacing={2} alignItems="center">
                                        <Pagination
                                            count={pagination.totalPages}
                                            page={pagination.page}
                                            onChange={(e, page) =>
                                                setPagination(prev => ({ ...prev, page }))
                                            }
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
                </Box>
            </Box>

            <MapModal
                open={mapOpen}
                onClose={() => setMapOpen(false)}
            />
        </Container>
    );
};

export default UserCoworkingPage;