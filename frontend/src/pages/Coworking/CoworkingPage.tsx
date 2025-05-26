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
import { fetchAllLocations } from '../../api/location';
import { fetchFacilityTypes } from '../../api/facilityType';
import { Coworking } from '../../types/coworking';
import { Category } from '../../types/category';
import { Location } from '../../types/location';
import { FacilityType } from '../../types/facilityType';
import SortSelect from '../../components/SortSelect';
import { useNavigate } from "react-router-dom";

const UserCoworkingPage: React.FC = () => {
    const [coworkings, setCoworkings] = useState<Coworking[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const [sortOption, setSortOption] = useState<string>('');
    const navigate = useNavigate();

    // Filters data
    const [categories, setCategories] = useState<Category[]>([]);
    const [locations, setLocations] = useState<Location[]>([]);
    const [facilityTypes, setFacilityTypes] = useState<FacilityType[]>([]);
    const [activeFilters, setActiveFilters] = useState<any>({});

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
                    fetchAllLocations(),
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

    return (
        <Container sx={{ mt: 4 }}>
            {/*<Typography variant="h4" align="center" gutterBottom>*/}
            {/*    Найди коворкинг*/}
            {/*</Typography>*/}

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <Button variant="contained" onClick={handleProfile}>
                    Профиль
                </Button>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <Button variant="contained" onClick={handleRentals}>
                    Аренды
                </Button>
            </div>

            <Box display="flex" gap={4}>
                <Box width="25%">
                    <FilterSidebar
                        categories={categories}
                        locations={locations}
                        facilityTypes={facilityTypes}
                        onFilterChange={handleFilterChange}
                        onReset={handleResetFilters}
                    />
                </Box>

                <Box flex={1}>

                    <Box display="flex" justifyContent="flex-end" mb={2} width={250}>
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
        </Container>
    );
};

export default UserCoworkingPage;
