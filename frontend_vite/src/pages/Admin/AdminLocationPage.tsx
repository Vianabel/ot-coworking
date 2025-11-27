// AdminLocationPage.tsx
import React, { useEffect, useState, useCallback } from 'react';
import {
    Container,
    Typography,
    Button,
    Box,
    Fade,
    Zoom,
    Chip,
    Alert,
    CircularProgress,
    Paper,
    TextField,
    Pagination,
    Stack
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { fetchLocations, deleteLocation } from '../../api/location';
import { Location } from '../../types/location';
import AdminLocationCard from '../../components/AdminLocationCard';
import ConfirmDeleteDialog from '../../components/ConfirmDeleteDialog';
import LocationModal from '../../components/LocationModal';
import AddIcon from '@mui/icons-material/Add';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import PlaceIcon from '@mui/icons-material/Place';
import SearchIcon from '@mui/icons-material/Search';

const AdminLocationPage: React.FC = () => {
    const [locations, setLocations] = useState<Location[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const navigate = useNavigate();

    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [locationToDelete, setLocationToDelete] = useState<number | null>(null);
    const [modalOpen, setModalOpen] = useState(false);
    const [editingLocation, setEditingLocation] = useState<Location | null>(null);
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
        setError("");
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
        } catch (err) {
            console.error('Error fetching locations', err);
            setError('Ошибка загрузки адресов.');
        } finally {
            setLoading(false);
        }
    }, [pagination.limit]);

    // Загрузка данных при изменении страницы или поискового запроса
    useEffect(() => {
        loadLocations(pagination.page, debouncedSearch);
    }, [pagination.page, debouncedSearch, loadLocations]);

    const handleDeleteClick = (id: number) => {
        setLocationToDelete(id);
        setDeleteDialogOpen(true);
    };

    const handleEditClick = (location: Location) => {
        setEditingLocation(location);
        setModalOpen(true);
    };

    const handleAddClick = () => {
        setEditingLocation(null);
        setModalOpen(true);
    };

    const handleModalClose = () => {
        setModalOpen(false);
        setEditingLocation(null);
    };

    const handleModalSuccess = (message: string, locationData?: Location, isEdit?: boolean) => {
        setSuccess(message);

        // После успешного добавления/редактирования перезагружаем данные
        loadLocations(pagination.page, debouncedSearch);

        setTimeout(() => setSuccess(""), 3000);
    };

    const handleDeleteConfirm = async (confirm: boolean) => {
        setDeleteDialogOpen(false);
        if (confirm && locationToDelete !== null) {
            try {
                await deleteLocation(locationToDelete);
                setSuccess('Адрес успешно удалена!');

                // Перезагружаем данные с текущими параметрами
                await loadLocations(pagination.page, debouncedSearch);

                setTimeout(() => setSuccess(""), 3000);
            } catch (err) {
                console.error('Error deleting location', err);
                setError('Ошибка удаления адреса.');
            }
        }
        setLocationToDelete(null);
    };

    const handleBack = () => {
        navigate('/admin/dashboard');
    };

    const handlePageChange = (event: React.ChangeEvent<unknown>, page: number) => {
        setPagination(prev => ({ ...prev, page }));
    };

    return (
        <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
            {/* Заголовок и кнопки */}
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
                        Назад в панель управления
                    </Button>

                    <Box sx={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: 2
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
                                <PlaceIcon sx={{ fontSize: 40 }} />
                                Управление адресами
                            </Typography>
                            <Typography variant="h6" color="text.secondary" sx={{ mt: 1 }}>
                                Создавайте и управляйте адресами коворкингов
                            </Typography>
                        </Box>

                        <Zoom in={true} timeout={1000}>
                            <Button
                                variant="contained"
                                startIcon={<AddIcon />}
                                onClick={handleAddClick}
                                sx={{
                                    px: 4,
                                    py: 1.5,
                                    borderRadius: 3,
                                    fontSize: '1.1rem',
                                    fontWeight: 600,
                                    textTransform: 'none',
                                    boxShadow: 3,
                                    '&:hover': {
                                        boxShadow: 6,
                                        transform: 'translateY(-2px)',
                                        transition: 'all 0.3s ease'
                                    }
                                }}
                            >
                                Добавить адрес
                            </Button>
                        </Zoom>
                    </Box>

                    {/* Поиск и статистика */}
                    <Fade in={!loading} timeout={1200}>
                        <Box sx={{ display: 'flex', gap: 2, mt: 3, flexWrap: 'wrap', alignItems: 'center' }}>
                            <TextField
                                placeholder="Поиск по стране, городу, улице..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                sx={{
                                    minWidth: 300,
                                    '& .MuiOutlinedInput-root': {
                                        borderRadius: 2
                                    }
                                }}
                                InputProps={{
                                    startAdornment: <SearchIcon sx={{ mr: 1, color: 'text.secondary' }} />
                                }}
                            />
                            <Chip
                                label={`Всего адресов: ${pagination.total}`}
                                variant="outlined"
                                color="primary"
                                sx={{ px: 2, py: 1, fontSize: '0.9rem' }}
                            />
                            <Chip
                                label={`Страница ${pagination.page} из ${pagination.totalPages}`}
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
                {success && (
                    <Fade in={!!success}>
                        <Alert severity="success" sx={{ borderRadius: 2 }}>
                            {success}
                        </Alert>
                    </Fade>
                )}
            </Box>

            {/* Сетка адресов */}
            {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', mt: 8 }}>
                    <Zoom in={true}>
                        <Box sx={{ textAlign: 'center' }}>
                            <CircularProgress size={60} thickness={4} />
                            <Typography variant="h6" sx={{ mt: 2, color: 'text.secondary' }}>
                                Загрузка адресов...
                            </Typography>
                        </Box>
                    </Zoom>
                </Box>
            ) : (
                <>
                    {locations.length === 0 ? (
                        <Fade in={true}>
                            <Paper
                                sx={{
                                    p: 8,
                                    textAlign: 'center',
                                    borderRadius: 4,
                                    background: 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)'
                                }}
                            >
                                <PlaceIcon sx={{ fontSize: 80, color: 'text.secondary', mb: 2 }} />
                                <Typography variant="h5" color="text.secondary" gutterBottom>
                                    Адреса не найдены
                                </Typography>
                                <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
                                    {debouncedSearch ? 'Попробуйте изменить поисковый запрос' : 'Создайте первый адрес для ваших коворкингов'}
                                </Typography>
                                <Button
                                    variant="contained"
                                    startIcon={<AddIcon />}
                                    onClick={handleAddClick}
                                    size="large"
                                >
                                    Добавить адрес
                                </Button>
                            </Paper>
                        </Fade>
                    ) : (
                        <>
                            <Box
                                sx={{
                                    display: 'grid',
                                    gridTemplateColumns: {
                                        xs: '1fr',
                                        sm: 'repeat(2, 1fr)',
                                        md: 'repeat(3, 1fr)',
                                        lg: 'repeat(4, 1fr)'
                                    },
                                    gap: 3,
                                    width: '100%',
                                    mb: 4
                                }}
                            >
                                {locations.map((location, index) => (
                                    <Zoom
                                        key={location.id}
                                        in={true}
                                        style={{ transitionDelay: `${index * 100}ms` }}
                                    >
                                        <Box>
                                            <AdminLocationCard
                                                location={location}
                                                onDelete={() => handleDeleteClick(location.id)}
                                                onEdit={() => handleEditClick(location)}
                                            />
                                        </Box>
                                    </Zoom>
                                ))}
                            </Box>

                            {/* Пагинация */}
                            {pagination.totalPages > 1 && (
                                <Fade in={true}>
                                    <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
                                        <Stack spacing={2} alignItems="center">
                                            <Pagination
                                                count={pagination.totalPages}
                                                page={pagination.page}
                                                onChange={handlePageChange}
                                                color="primary"
                                                size="large"
                                                showFirstButton
                                                showLastButton
                                                sx={{
                                                    '& .MuiPaginationItem-root': {
                                                        borderRadius: 2,
                                                        fontWeight: 600
                                                    }
                                                }}
                                            />
                                            <Typography variant="body2" color="text.secondary">
                                                Показано {locations.length} из {pagination.total} адресов
                                            </Typography>
                                        </Stack>
                                    </Box>
                                </Fade>
                            )}
                        </>
                    )}
                </>
            )}

            {/* Модальное окно для добавления/редактирования */}
            <LocationModal
                open={modalOpen}
                location={editingLocation}
                onClose={handleModalClose}
                onSuccess={handleModalSuccess}
                onError={setError}
            />

            {/* Диалог подтверждения удаления */}
            <ConfirmDeleteDialog
                open={deleteDialogOpen}
                itemName={locationToDelete ?
                    locations.find(l => l.id === locationToDelete)?.addres || 'этот адрес'
                    : 'этот адрес'}
                onClose={handleDeleteConfirm}
            />
        </Container>
    );
};

export default AdminLocationPage;