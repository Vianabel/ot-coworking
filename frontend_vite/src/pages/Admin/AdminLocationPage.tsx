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
import { fetchLocations, deleteLocation } from '../../api/location';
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
    const [debouncedSearch, setDebouncedSearch] = useState('');

    const [pagination, setPagination] = useState({
        page: 1,
        limit: 8,
        total: 0,
        totalPages: 1
    });

    // Debounce для поиска
    useEffect(() => {
        const timeout = setTimeout(() => {
            setDebouncedSearch(searchQuery.trim());
            setPagination(prev => ({ ...prev, page: 1 })); // Сбрасываем на первую страницу при поиске
        }, 500);

        return () => clearTimeout(timeout);
    }, [searchQuery]);

    const loadLocations = useCallback(async (page: number = 1, search: string = '') => {
        setLoading(true);
        try {
            const { data, total, totalPages } = await fetchLocations(
                page,
                pagination.limit,
                search
            );

            setLocations(data);
            setPagination(prev => ({
                ...prev,
                page,
                total,
                totalPages
            }));
            setError('');
        } catch (err) {
            setError('Failed to load locations');
            console.error(err);
        } finally {
            setLoading(false);
        }
    }, [pagination.limit]);

    // Загрузка данных при изменении страницы или поискового запроса
    useEffect(() => {
        loadLocations(pagination.page, debouncedSearch);
    }, [pagination.page, debouncedSearch, loadLocations]);

    const handleDeleteConfirm = async (confirm: boolean) => {
        setDeleteDialogOpen(false);
        if (confirm && locationToDelete !== null) {
            try {
                await deleteLocation(locationToDelete);
                // Перезагружаем данные с текущими параметрами
                await loadLocations(pagination.page, debouncedSearch);
            } catch (err) {
                setError('Failed to delete location');
            }
        }
        setLocationToDelete(null);
    };

    const handleBack = () => {
        navigate('/admin/dashboard');
    };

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
                <Button
                    variant="contained"
                    color="success"
                    onClick={() => navigate('/admin/locations/add')}
                >
                    Добавить адрес
                </Button>
            </Box>

            {/* Поле поиска */}
            <Box sx={{ mb: 3 }}>
                <TextField
                    fullWidth
                    label="Поиск по стране, городу, улице или адресу"
                    variant="outlined"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    InputProps={{
                        endAdornment: loading && <CircularProgress size={20} />
                    }}
                />
            </Box>

            {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', mt: 3 }}>
                    <CircularProgress />
                </Box>
            ) : (
                <>
                    {error && (
                        <Typography color="error" align="center" sx={{ mb: 2 }}>
                            {error}
                        </Typography>
                    )}

                    {/* Сетка карточек */}
                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))',
                        gap: '16px',
                        width: '100%'
                    }}>
                        {locations.length === 0 ? (
                            <Typography align="center" gridColumn="1/-1" sx={{ mt: 3 }}>
                                {debouncedSearch
                                    ? 'Подходящих локаций не найдено'
                                    : 'Локации недоступны'
                                }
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
                                    {pagination.total > 0 && ` (Всего: ${pagination.total})`}
                                </Typography>
                            </Stack>
                        </Box>
                    )}

                    {/* Диалог подтверждения удаления */}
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