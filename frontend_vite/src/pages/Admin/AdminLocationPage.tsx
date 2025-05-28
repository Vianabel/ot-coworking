import React, { useEffect, useState, useCallback } from 'react';
import {
    Container,
    Typography,
    Button,
    Box,
    CircularProgress,
    TextField,
    Pagination,
    Stack
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { fetchLocations, deleteLocation, fetchAllLocations } from '../../api/location';
import { Location } from '../../types/location';
import AdminLocationCard from '../../components/AdminLocationCard';
import ConfirmDeleteDialog from '../../components/ConfirmDeleteDialog';

const AdminLocationPage: React.FC = () => {
    const [locations, setLocations] = useState<Location[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const navigate = useNavigate();

    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [locationToDelete, setLocationToDelete] = useState<number | null>(null);

    const [searchQuery, setSearchQuery] = useState('');
    const [pagination, setPagination] = useState({
        page: 1,
        limit: 8,
        total: 0,
        totalPages: 1
    });

    const loadPaginatedLocations = async (page: number = 1) => {
        setLoading(true);
        try {
            const { data, total, totalPages } = await fetchLocations(page, pagination.limit);
            setLocations(data);
            setPagination(prev => ({
                ...prev,
                page,
                total,
                totalPages
            }));
        } catch (err) {
            setError('Failed to load locations');
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = useCallback(async () => {
        if (!searchQuery.trim()) {
            loadPaginatedLocations(1);
            return;
        }

        setLoading(true);
        try {
            const allLocations = await fetchAllLocations();
            const filtered = allLocations.filter(location => {
                const searchString = `
                    ${location.country?.toLowerCase() || ''}
                    ${location.city?.toLowerCase() || ''}
                    ${location.street?.toLowerCase() || ''}
                    ${location.addres?.toLowerCase() || ''}
                `.replace(/\s+/g, ' ');

                return searchString.includes(searchQuery.toLowerCase().trim());
            });

            setLocations(filtered.slice(0, pagination.limit));
            setPagination(prev => ({
                ...prev,
                page: 1,
                total: filtered.length,
                totalPages: Math.ceil(filtered.length / prev.limit)
            }));
        } catch (err) {
            setError('Failed to search locations');
        } finally {
            setLoading(false);
        }
    }, [searchQuery, pagination.limit]);

    useEffect(() => {
        if (!searchQuery) {
            loadPaginatedLocations(pagination.page);
        }
    }, [pagination.page]);

    useEffect(() => {
        const timer = setTimeout(() => {
            if (searchQuery) {
                handleSearch();
            } else {
                loadPaginatedLocations(1);
            }
        }, 500);

        return () => clearTimeout(timer);
    }, [searchQuery]);

    const handleDeleteConfirm = async (confirm: boolean) => {
        setDeleteDialogOpen(false);
        if (confirm && locationToDelete !== null) {
            try {
                await deleteLocation(locationToDelete);
                if (searchQuery) {
                    await handleSearch();
                } else {
                    await loadPaginatedLocations(pagination.page);
                }
            } catch (err) {
                setError('Failed to delete location');
            }
        }
        setLocationToDelete(null);
    };

    const handleBack = () =>{
        navigate('/admin/dashboard');
    }

    return (
        <Container sx={{ mt: 4 }}>
            <Button
                variant="contained"
                onClick={handleBack}
                sx={{
                    mb: 2,
                    backgroundColor: '#6c757d',
                    '&:hover': { backgroundColor: '#5a6268' }
                }}
            >
                Вернуться назад
            </Button>

            <Typography variant="h4" align="center" gutterBottom>
                Управление адресами
            </Typography>

            <Box textAlign="left" mb={2}>
                <Button variant="contained" color="success" onClick={() => navigate('/admin/locations/add')}>
                    Добавить адрес
                </Button>
            </Box>

            <Box sx={{ mb: 3 }}>
                <TextField
                    fullWidth
                    label="Поиск по городу улице или описанию"
                    variant="outlined"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    InputProps={{
                        endAdornment: loading && <CircularProgress size={20} />
                    }}
                />
            </Box>

            {loading ? (
                <Typography align="center">Loading locations...</Typography>
            ) : (
                <>
                    {error && <Typography color="error" align="center">{error}</Typography>}

                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))',
                        gap: '16px',
                        width: '100%'
                    }}>
                        {locations.length === 0 ? (
                            <Typography align="center" gridColumn="1/-1">
                                {searchQuery ? 'Подходящих локаций не найдено' : 'Локации недоступны'}
                            </Typography>
                        ) : (
                            locations.map((location) => (
                                <AdminLocationCard
                                    key={location.id}
                                    location={location}
                                    onDelete={(id) => {
                                        setLocationToDelete(id);
                                        setDeleteDialogOpen(true);
                                    }}
                                />
                            ))
                        )}
                    </div>

                    {pagination.totalPages > 1 && (
                        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 3 }}>
                            <Stack spacing={2}>
                                <Pagination
                                    count={pagination.totalPages}
                                    page={pagination.page}
                                    onChange={(e, page) => setPagination(prev => ({ ...prev, page }))}
                                    color="primary"
                                    showFirstButton
                                    showLastButton
                                />
                                <Typography align="center">
                                    Страница {pagination.page} из {pagination.totalPages}
                                </Typography>
                            </Stack>
                        </Box>
                    )}

                    <ConfirmDeleteDialog
                        open={deleteDialogOpen}
                        itemName={locations.find(l => l.id === locationToDelete)?.addres || 'эту локацию'}
                        onClose={handleDeleteConfirm}
                    />
                </>
            )}
        </Container>
    );
};

export default AdminLocationPage;