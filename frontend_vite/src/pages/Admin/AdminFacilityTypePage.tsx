import React, { useEffect, useState } from 'react';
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
    FormControl,
    InputLabel,
    Select,
    MenuItem,
    Pagination
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { fetchFacilityTypes, deleteFacilityType } from '../../api/facilityType';
import { fetchFacilityCategories } from '../../api/facilityCategory';
import { FacilityType, FacilityTypePagination } from '../../types/facilityType';
import { FacilityCategory } from '../../types/facilityCategory';
import AdminFacilityTypeCard from '../../components/AdminFacilityTypeCard';
import ConfirmDeleteDialog from '../../components/ConfirmDeleteDialog';
import FacilityTypeModal from '../../components/FacilityTypeModal';
import AddIcon from '@mui/icons-material/Add';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import SettingsIcon from '@mui/icons-material/Settings';
import FilterListIcon from '@mui/icons-material/FilterList';

const AdminFacilityTypePage: React.FC = () => {
    const [pagination, setPagination] = useState<FacilityTypePagination>({
        data: [],
        total: 0,
        page: 1,
        totalPages: 1
    });
    const [categories, setCategories] = useState<FacilityCategory[]>([]);
    const [selectedCategory, setSelectedCategory] = useState<string>('all');
    const [loading, setLoading] = useState(true);
    const [categoriesLoading, setCategoriesLoading] = useState(true);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const navigate = useNavigate();

    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [facilityTypeToDelete, setFacilityTypeToDelete] = useState<FacilityType | null>(null);
    const [modalOpen, setModalOpen] = useState(false);
    const [editingFacilityType, setEditingFacilityType] = useState<FacilityType | null>(null);

    const loadData = async (page: number = 1, category: string = 'all') => {
        setLoading(true);
        setError('');
        try {
            const categoryId = category && category !== 'all' ? parseInt(category) : undefined;
            const data = await fetchFacilityTypes(page, 12, categoryId);
            setPagination(data);
        } catch (err) {
            console.error('Error loading data:', err);
            setError('Ошибка загрузки данных');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const loadCategories = async () => {
            setCategoriesLoading(true);
            try {
                const categoriesData = await fetchFacilityCategories();
                setCategories(categoriesData);
            } catch (err) {
                console.error('Error loading categories:', err);
                setError('Ошибка загрузки категорий');
            } finally {
                setCategoriesLoading(false);
            }
        };

        loadCategories();
        loadData(1, selectedCategory);
    }, []);

    const handleCategoryChange = (event: any) => {
        const newCategory = event.target.value as string;
        setSelectedCategory(newCategory);
        loadData(1, newCategory);
    };

    const handlePageChange = (event: React.ChangeEvent<unknown>, page: number) => {
        loadData(page, selectedCategory);
    };

    const handleDeleteClick = (facilityType: FacilityType) => {
        setFacilityTypeToDelete(facilityType);
        setDeleteDialogOpen(true);
    };

    const handleEditClick = (facilityType: FacilityType) => {
        setEditingFacilityType(facilityType);
        setModalOpen(true);
    };

    const handleAddClick = () => {
        setEditingFacilityType(null);
        setModalOpen(true);
    };

    const handleModalClose = () => {
        setModalOpen(false);
        setEditingFacilityType(null);
    };

    const handleModalSuccess = (message: string, facilityTypeData?: FacilityType, isEdit?: boolean) => {
        setSuccess(message);
        if (facilityTypeData) {
            loadData(pagination.page, selectedCategory);
        }
        setTimeout(() => setSuccess(""), 3000);
    };

    const handleDeleteConfirm = async (confirm: boolean) => {
        setDeleteDialogOpen(false);
        if (confirm && facilityTypeToDelete) {
            try {
                await deleteFacilityType(facilityTypeToDelete.id);
                setSuccess('Тип оборудования успешно удален!');
                loadData(pagination.page, selectedCategory);
                setTimeout(() => setSuccess(""), 3000);
            } catch (err) {
                console.error('Error deleting facility type:', err);
                setError('Ошибка удаления типа оборудования');
            }
        }
        setFacilityTypeToDelete(null);
    };

    const handleManageProperties = (facilityType: FacilityType) => {
        navigate(`/admin/facility-types/${facilityType.id}`);
    };

    const handleBack = () => navigate('/admin/dashboard');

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
                                <SettingsIcon sx={{ fontSize: 40 }} />
                                Управление типами оборудования
                            </Typography>
                            <Typography variant="h6" color="text.secondary" sx={{ mt: 1 }}>
                                Создавайте и управляйте типами оборудования для коворкингов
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
                                Добавить тип
                            </Button>
                        </Zoom>
                    </Box>

                    {/* Статистика и фильтры */}
                    <Fade in={!loading} timeout={1200}>
                        <Box sx={{ display: 'flex', gap: 2, mt: 3, flexWrap: 'wrap', alignItems: 'center' }}>
                            <Chip
                                label={`Типов оборудования: ${pagination.total}`}
                                variant="outlined"
                                color="primary"
                                sx={{ px: 2, py: 1, fontSize: '0.9rem' }}
                            />

                            <FormControl sx={{ minWidth: 200 }} size="small">
                                <InputLabel>
                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                        <FilterListIcon fontSize="small" />
                                        Категория
                                    </Box>
                                </InputLabel>
                                <Select
                                    value={selectedCategory}
                                    onChange={handleCategoryChange}
                                    label="Категория"
                                    disabled={categoriesLoading}
                                    sx={{ borderRadius: 2 }}
                                >
                                    <MenuItem value="all">Все категории</MenuItem>
                                    {categories.map(category => (
                                        <MenuItem
                                            key={category.id}
                                            value={category.id.toString()}
                                        >
                                            {category.name}
                                        </MenuItem>
                                    ))}
                                </Select>
                            </FormControl>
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

            {/* Сетка типов оборудования */}
            {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', mt: 8 }}>
                    <Zoom in={true}>
                        <Box sx={{ textAlign: 'center' }}>
                            <CircularProgress size={60} thickness={4} />
                            <Typography variant="h6" sx={{ mt: 2, color: 'text.secondary' }}>
                                Загрузка типов оборудования...
                            </Typography>
                        </Box>
                    </Zoom>
                </Box>
            ) : (
                <>
                    {pagination.data.length === 0 ? (
                        <Fade in={true}>
                            <Paper
                                sx={{
                                    p: 8,
                                    textAlign: 'center',
                                    borderRadius: 4,
                                    background: 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)'
                                }}
                            >
                                <SettingsIcon sx={{ fontSize: 80, color: 'text.secondary', mb: 2 }} />
                                <Typography variant="h5" color="text.secondary" gutterBottom>
                                    Типы оборудования не найдены
                                </Typography>
                                <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
                                    {selectedCategory === 'all'
                                        ? 'Создайте первый тип оборудования для ваших коворкингов'
                                        : 'Нет типов оборудования в выбранной категории'
                                    }
                                </Typography>
                                <Button
                                    variant="contained"
                                    startIcon={<AddIcon />}
                                    onClick={handleAddClick}
                                    size="large"
                                >
                                    Добавить тип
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
                                    width: '100%'
                                }}
                            >
                                {pagination.data.map((facilityType, index) => (
                                    <Zoom
                                        key={facilityType.id}
                                        in={true}
                                        style={{ transitionDelay: `${index * 100}ms` }}
                                    >
                                        <Box>
                                            <AdminFacilityTypeCard
                                                facilityType={facilityType}
                                                onDelete={() => handleDeleteClick(facilityType)}
                                                onEdit={() => handleEditClick(facilityType)}
                                                onManageProperties={() => handleManageProperties(facilityType)}
                                            />
                                        </Box>
                                    </Zoom>
                                ))}
                            </Box>

                            {/* Пагинация */}
                            {pagination.totalPages > 1 && (
                                <Fade in={true}>
                                    <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
                                        <Pagination
                                            count={pagination.totalPages}
                                            page={pagination.page}
                                            onChange={handlePageChange}
                                            color="primary"
                                            size="large"
                                            sx={{
                                                '& .MuiPaginationItem-root': {
                                                    borderRadius: 2,
                                                    fontWeight: 600
                                                }
                                            }}
                                        />
                                    </Box>
                                </Fade>
                            )}
                        </>
                    )}
                </>
            )}

            {/* Модальное окно для добавления/редактирования */}
            <FacilityTypeModal
                open={modalOpen}
                facilityType={editingFacilityType}
                categories={categories}
                onClose={handleModalClose}
                onSuccess={handleModalSuccess}
                onError={setError}
            />

            {/* Диалог подтверждения удаления */}
            <ConfirmDeleteDialog
                open={deleteDialogOpen}
                itemName={facilityTypeToDelete?.id ?
                    `тип оборудования #${facilityTypeToDelete.id}` :
                    'этот тип оборудования'}
                onClose={handleDeleteConfirm}
            />
        </Container>
    );
};

export default AdminFacilityTypePage;