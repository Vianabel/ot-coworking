import React, { useEffect, useState } from 'react';
import {
    Container,
    Typography,
    Pagination,
    Stack,
    Box, Button,
} from '@mui/material';
import CoworkingCard from '../../components/CoworkingCard';
import CoworkingSearchBar from '../../components/CoworkingSearchBar';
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

    return (
        <Container sx={{ mt: 4 }}>
            {/*<Typography variant="h4" align="center" gutterBottom>*/}
            {/*    Найди коворкинг*/}
            {/*</Typography>*/}

            <Box sx={{ display: 'flex', flexDirection: 'row', justifyContent: 'flex-end', gap: 2 }}>
                <Button variant="contained" sx={{ backgroundColor: '#c0c0c0', color: '#333' }} onClick={handleProfile}>
                    Профиль
                </Button>

                <Button variant="contained" sx={{ backgroundColor: '#c0c0c0', color: '#333' }} onClick={handleRentals}>
                    Аренды
                </Button>

                <Button variant="contained" sx={{ backgroundColor: '#c0c0c0', color: '#333' }} onClick={handleFavorites}>
                    Избранное
                </Button>

                <Button
                    variant="contained"
                    sx={{ backgroundColor: isAuthenticated ? '#ff8a8a' : '#1976d2', color: isAuthenticated ? '#333' : 'white' }}
                    onClick={handleLogout}
                >
                    {isAuthenticated ? 'Выйти с аккаунта' : 'Войти в аккаунт'}
                </Button>
            </Box>

            <Button
                variant="contained"
                onClick={() => setMapOpen(true)}
                sx={{ mt: 2, mb: 2 }}
            >
                Показать на карте
            </Button>

            <MapModal
                open={mapOpen}
                onClose={() => setMapOpen(false)}
            />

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

                            {/*кнопка сравнения*/}
                            <CompareToggleBtn />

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
        </Container>
    );
};

export default UserCoworkingPage;
