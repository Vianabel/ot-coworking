import React, { useEffect, useState } from 'react';
import {
    Container,
    Typography,
    Button,
    Pagination,
    Stack,
    Box,
    Fade,
    Zoom,
    Chip,
    Alert,
    CircularProgress,
    Paper
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { deleteCoworking, fetchFilteredCoworkings } from '../../api/coworking';
import { fetchCitiesForFilter } from '../../api/location';
import { fetchCategories } from '../../api/category';
import { fetchFacilityTypes } from '../../api/facilityType';
import { Coworking } from '../../types/coworking';
import { Category } from '../../types/category';
import { Location } from '../../types/location';
import { FacilityType } from '../../types/facilityType';
import AdminCoworkingCard from '../../components/AdminCoworkingCard';
import ConfirmDeleteDialog from '../../components/ConfirmDeleteDialog';
import FilterSidebar from '../../components/FilterSidebar';
import CoworkingModal from '../../components/CoworkingModal';
import AddIcon from '@mui/icons-material/Add';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import WorkspacePremiumIcon from '@mui/icons-material/WorkspacePremium';
import axios from "axios";

const AdminCoworkingPage: React.FC = () => {
    const [coworkings, setCoworkings] = useState<Coworking[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [coworkingToDelete, setCoworkingToDelete] = useState<number | null>(null);
    const [modalOpen, setModalOpen] = useState(false);
    const [editingCoworking, setEditingCoworking] = useState<Coworking | null>(null);
    const navigate = useNavigate();

    // Фильтры и данные для фильтров
    const [categories, setCategories] = useState<Category[]>([]);
    const [locations, setLocations] = useState<Location[]>([]);
    const [facilityTypes, setFacilityTypes] = useState<FacilityType[]>([]);

    const [pagination, setPagination] = useState({
        page: 1,
        limit: 6,
        total: 0,
        totalPages: 1
    });

    const [activeFilters, setActiveFilters] = useState<any>({});

    useEffect(() => {
        const loadFilterData = async () => {
            try {
                const [cats, locs, facs] = await Promise.all([
                    fetchCategories(),
                    fetchCitiesForFilter(),
                    fetchFacilityTypes()
                ]);


                setCategories(cats);
                setLocations(locs);
                setFacilityTypes(facs);
            } catch (err) {
                console.error('Ошибка загрузки данных из фильтра:', err);
            }
        };
        loadFilterData();
    }, []);

    const loadData = async (page: number = 1, filters: any = {}) => {
        setLoading(true);
        try {
            const { data, total, totalPages } = await fetchFilteredCoworkings(filters, page, pagination.limit);
            setCoworkings(data);
            setPagination(prev => ({
                ...prev,
                page,
                total,
                totalPages
            }));
        } catch (err) {
            if (axios.isAxiosError(err)) {
                setError(err.response?.data?.message || 'Ошибка загрузки коворкингов');
            } else {
                setError('Неизвестная ошибка');
            }
        } finally {
            setLoading(false);
        }
    };

    const handleDeleteClick = (id: number) => {
        setCoworkingToDelete(id);
        setDeleteDialogOpen(true);
    };

    const handleEditClick = (coworking: Coworking) => {
        setEditingCoworking(coworking);
        setModalOpen(true);
    };

    const handleAddClick = () => {
        setEditingCoworking(null);
        setModalOpen(true);
    };

    const handleModalClose = () => {
        setModalOpen(false);
        setEditingCoworking(null);
    };

    const handleModalSuccess = (message: string, coworkingData?: Coworking, isEdit?: boolean) => {
        setSuccess(message);
        loadData(pagination.page, activeFilters);
        setTimeout(() => setSuccess(""), 3000);
    };

    const handleDeleteConfirm = async (confirm: boolean) => {
        setDeleteDialogOpen(false);
        if (confirm && coworkingToDelete !== null) {
            try {
                await deleteCoworking(coworkingToDelete);
                setSuccess('Коворкинг успешно удален!');
                loadData(pagination.page, activeFilters);
                setTimeout(() => setSuccess(""), 3000);
            } catch (err) {
                console.error('Error deleting coworking', err);
                setError('Ошибка удаления коворкинга.');
            }
        }
        setCoworkingToDelete(null);
    };

    const handleFilterChange = (filters: any) => {
        setActiveFilters(filters);
        loadData(1, filters);
    };

    const handleResetFilters = () => {
        setActiveFilters({});
        loadData(1, {});
    };

    const handleBack = () => {
        navigate('/admin/dashboard');
    };

    useEffect(() => {
        loadData(pagination.page, activeFilters);
    }, [pagination.page, activeFilters]);

    return (
        <Container maxWidth="xl" sx={{ mt: 4, mb: 4 }}>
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
                                <WorkspacePremiumIcon sx={{ fontSize: 40 }} />
                                Управление коворкингами
                            </Typography>
                            <Typography variant="h6" color="text.secondary" sx={{ mt: 1 }}>
                                Создавайте и управляйте коворкингами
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
                                Добавить коворкинг
                            </Button>
                        </Zoom>
                    </Box>

                    {/* Статистика */}
                    <Fade in={!loading} timeout={1200}>
                        <Box sx={{ display: 'flex', gap: 2, mt: 3, flexWrap: 'wrap' }}>
                            <Chip
                                label={`Всего коворкингов: ${pagination.total}`}
                                variant="outlined"
                                color="primary"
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

            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '300px 1fr' }, gap: 4 }}>
                {/* Сайдбар фильтров */}
                <Fade in={true} timeout={800}>
                    <Box>
                        <FilterSidebar
                            categories={categories}
                            locations={locations}
                            facilityTypes={facilityTypes}
                            onFilterChange={handleFilterChange}
                            onReset={handleResetFilters}
                        />
                    </Box>
                </Fade>

                {/* Основной контент */}
                <Box>
                    {loading ? (
                        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 8 }}>
                            <Zoom in={true}>
                                <Box sx={{ textAlign: 'center' }}>
                                    <CircularProgress size={60} thickness={4} />
                                    <Typography variant="h6" sx={{ mt: 2, color: 'text.secondary' }}>
                                        Загрузка коворкингов...
                                    </Typography>
                                </Box>
                            </Zoom>
                        </Box>
                    ) : (
                        <>
                            {coworkings.length === 0 ? (
                                <Fade in={true}>
                                    <Paper
                                        sx={{
                                            p: 8,
                                            textAlign: 'center',
                                            borderRadius: 4,
                                            background: 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)'
                                        }}
                                    >
                                        <WorkspacePremiumIcon sx={{ fontSize: 80, color: 'text.secondary', mb: 2 }} />
                                        <Typography variant="h5" color="text.secondary" gutterBottom>
                                            Коворкинги не найдены
                                        </Typography>
                                        <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
                                            {Object.keys(activeFilters).length > 0
                                                ? 'Попробуйте изменить параметры фильтрации'
                                                : 'Создайте первый коворкинг'
                                            }
                                        </Typography>
                                        <Button
                                            variant="contained"
                                            startIcon={<AddIcon />}
                                            onClick={handleAddClick}
                                            size="large"
                                        >
                                            Добавить коворкинг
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
                                                lg: 'repeat(2, 1fr)'
                                            },
                                            gap: 3,
                                            mb: 4
                                        }}
                                    >
                                        {coworkings.map((coworking, index) => (
                                            <Zoom
                                                key={coworking.id}
                                                in={true}
                                                style={{ transitionDelay: `${index * 100}ms` }}
                                            >
                                                <Box>
                                                    <AdminCoworkingCard
                                                        coworking={coworking}
                                                        onDelete={() => handleDeleteClick(coworking.id)}
                                                        onEdit={() => handleEditClick(coworking)}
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
                                                        onChange={(e, page) => setPagination(prev => ({ ...prev, page }))}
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
                                                        Показано {coworkings.length} из {pagination.total} коворкингов
                                                    </Typography>
                                                </Stack>
                                            </Box>
                                        </Fade>
                                    )}
                                    <Box sx={{ display: 'flex', justifyContent: 'center', mt: 2 }}>
                                        <Chip
                                            label={`Страница ${pagination.page} из ${pagination.totalPages}`}
                                            variant="outlined"
                                            sx={{ px: 2, py: 1, fontSize: '0.9rem' }}
                                        />
                                    </Box>
                                </>
                            )}
                        </>
                    )}
                </Box>
            </Box>

            {/* Модальное окно для добавления/редактирования */}
            <CoworkingModal
                open={modalOpen}
                coworking={editingCoworking}
                onClose={handleModalClose}
                onSuccess={handleModalSuccess}
                onError={setError}
            />

            {/* Диалог подтверждения удаления */}
            <ConfirmDeleteDialog
                open={deleteDialogOpen}
                itemName={coworkingToDelete ?
                    coworkings.find(c => c.id === coworkingToDelete)?.name || 'этот коворкинг'
                    : 'этот коворкинг'}
                onClose={handleDeleteConfirm}
            />
        </Container>
    );
};

export default AdminCoworkingPage;