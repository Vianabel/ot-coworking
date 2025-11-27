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
    Paper
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { fetchFacilityCategories, deleteFacilityCategory } from '../../api/facilityCategory';
import { FacilityCategory } from '../../types/facilityCategory';
import AdminFacilityCategoryCard from '../../components/AdminFacilityCategoryCard';
import ConfirmDeleteDialog from '../../components/ConfirmDeleteDialog';
import FacilityCategoryModal from '../../components/FacilityCategoryModal';
import AddIcon from '@mui/icons-material/Add';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import BuildIcon from '@mui/icons-material/Build';

const AdminFacilityCategoryPage: React.FC = () => {
    const [facilityCategories, setFacilityCategories] = useState<FacilityCategory[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const navigate = useNavigate();

    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [facilityCategoryToDelete, setFacilityCategoryToDelete] = useState<number | null>(null);
    const [modalOpen, setModalOpen] = useState(false);
    const [editingFacilityCategory, setEditingFacilityCategory] = useState<FacilityCategory | null>(null);

    const loadFacilityCategories = async () => {
        setLoading(true);
        setError("");
        try {
            const data = await fetchFacilityCategories();
            setFacilityCategories(data);
        } catch (err) {
            console.error('Error fetching facility categories', err);
            setError('Ошибка загрузки категорий оборудования.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadFacilityCategories();
    }, []);

    const handleDeleteClick = (id: number) => {
        setFacilityCategoryToDelete(id);
        setDeleteDialogOpen(true);
    };

    const handleEditClick = (facilityCategory: FacilityCategory) => {
        setEditingFacilityCategory(facilityCategory);
        setModalOpen(true);
    };

    const handleAddClick = () => {
        setEditingFacilityCategory(null);
        setModalOpen(true);
    };

    const handleModalClose = () => {
        setModalOpen(false);
        setEditingFacilityCategory(null);
    };

    const handleModalSuccess = (message: string, facilityCategoryData?: FacilityCategory, isEdit?: boolean) => {
        setSuccess(message);

        if (facilityCategoryData) {
            if (isEdit) {
                // ОБНОВЛЯЕМ существующую категорию
                setFacilityCategories(prev =>
                    prev.map(fc => fc.id === facilityCategoryData.id ? facilityCategoryData : fc)
                );
            } else {
                // ДОБАВЛЯЕМ новую категорию в начало списка
                setFacilityCategories(prev => [facilityCategoryData, ...prev]);
            }
        }

        setTimeout(() => setSuccess(""), 3000);
    };

    const handleDeleteConfirm = async (confirm: boolean) => {
        setDeleteDialogOpen(false);
        if (confirm && facilityCategoryToDelete !== null) {
            try {
                await deleteFacilityCategory(facilityCategoryToDelete);
                setSuccess('Категория оборудования успешно удалена!');

                // УДАЛЯЕМ КАТЕГОРИЮ ИЗ СОСТОЯНИЯ БЕЗ ПЕРЕЗАГРУЗКИ
                setFacilityCategories(prevCategories =>
                    prevCategories.filter(fc => fc.id !== facilityCategoryToDelete)
                );

                setTimeout(() => setSuccess(""), 3000);
            } catch (err) {
                console.error('Error deleting facility category', err);
                setError('Ошибка удаления категории оборудования.');
            }
        }
        setFacilityCategoryToDelete(null);
    };

    const handleBack = () => {
        navigate('/admin/dashboard');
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
                                <BuildIcon sx={{ fontSize: 40 }} />
                                Управление категориями оборудования
                            </Typography>
                            <Typography variant="h6" color="text.secondary" sx={{ mt: 1 }}>
                                Создавайте и управляйте категориями оборудования для коворкингов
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
                                Добавить категорию
                            </Button>
                        </Zoom>
                    </Box>

                    {/* Статистика */}
                    <Fade in={!loading} timeout={1200}>
                        <Box sx={{ display: 'flex', gap: 2, mt: 3, flexWrap: 'wrap' }}>
                            <Chip
                                label={`Всего категорий: ${facilityCategories.length}`}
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

            {/* Сетка категорий */}
            {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', mt: 8 }}>
                    <Zoom in={true}>
                        <Box sx={{ textAlign: 'center' }}>
                            <CircularProgress size={60} thickness={4} />
                            <Typography variant="h6" sx={{ mt: 2, color: 'text.secondary' }}>
                                Загрузка категорий оборудования...
                            </Typography>
                        </Box>
                    </Zoom>
                </Box>
            ) : (
                <>
                    {facilityCategories.length === 0 ? (
                        <Fade in={true}>
                            <Paper
                                sx={{
                                    p: 8,
                                    textAlign: 'center',
                                    borderRadius: 4,
                                    background: 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)'
                                }}
                            >
                                <BuildIcon sx={{ fontSize: 80, color: 'text.secondary', mb: 2 }} />
                                <Typography variant="h5" color="text.secondary" gutterBottom>
                                    Категории оборудования не найдены
                                </Typography>
                                <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
                                    Создайте первую категорию оборудования для ваших коворкингов
                                </Typography>
                                <Button
                                    variant="contained"
                                    startIcon={<AddIcon />}
                                    onClick={handleAddClick}
                                    size="large"
                                >
                                    Добавить категорию
                                </Button>
                            </Paper>
                        </Fade>
                    ) : (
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
                            {facilityCategories.map((facilityCategory, index) => (
                                <Zoom
                                    key={facilityCategory.id}
                                    in={true}
                                    style={{ transitionDelay: `${index * 100}ms` }}
                                >
                                    <Box>
                                        <AdminFacilityCategoryCard
                                            facilityCategory={facilityCategory}
                                            onDelete={() => handleDeleteClick(facilityCategory.id)}
                                            onEdit={() => handleEditClick(facilityCategory)}
                                        />
                                    </Box>
                                </Zoom>
                            ))}
                        </Box>
                    )}
                </>
            )}

            {/* Модальное окно для добавления/редактирования */}
            <FacilityCategoryModal
                open={modalOpen}
                facilityCategory={editingFacilityCategory}
                onClose={handleModalClose}
                onSuccess={handleModalSuccess}
                onError={setError}
            />

            {/* Диалог подтверждения удаления */}
            <ConfirmDeleteDialog
                open={deleteDialogOpen}
                itemName={facilityCategoryToDelete ?
                    facilityCategories.find(fc => fc.id === facilityCategoryToDelete)?.name || 'эту категорию оборудования'
                    : 'эту категорию оборудования'}
                onClose={handleDeleteConfirm}
            />
        </Container>
    );
};

export default AdminFacilityCategoryPage;