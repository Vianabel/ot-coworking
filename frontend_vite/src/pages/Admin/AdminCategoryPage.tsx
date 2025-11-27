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
import { fetchCategories, deleteCategory } from '../../api/category';
import { Category } from '../../types/category';
import AdminCategoryCard from '../../components/AdminCategoryCard';
import ConfirmDeleteDialog from '../../components/ConfirmDeleteDialog';
import CategoryModal from '../../components/CategoryModal';
import AddIcon from '@mui/icons-material/Add';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import CategoryIcon from '@mui/icons-material/Category';

const AdminCategoryPage: React.FC = () => {
    const [categories, setCategories] = useState<Category[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const navigate = useNavigate();

    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [categoryToDelete, setCategoryToDelete] = useState<number | null>(null);
    const [modalOpen, setModalOpen] = useState(false);
    const [editingCategory, setEditingCategory] = useState<Category | null>(null);

    const loadCategories = async () => {
        setLoading(true);
        setError("");
        try {
            const data = await fetchCategories();
            setCategories(data);
        } catch (err) {
            console.error('Error fetching categories', err);
            setError('Ошибка загрузки категорий.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadCategories();
    }, []);

    const handleDeleteClick = (id: number) => {
        setCategoryToDelete(id);
        setDeleteDialogOpen(true);
    };

    const handleEditClick = (category: Category) => {
        setEditingCategory(category);
        setModalOpen(true);
    };

    const handleAddClick = () => {
        setEditingCategory(null);
        setModalOpen(true);
    };

    const handleModalClose = () => {
        setModalOpen(false);
        setEditingCategory(null);
    };

    const handleModalSuccess = (message: string, categoryData?: Category, isEdit?: boolean) => {
        setSuccess(message);

        if (categoryData) {
            if (isEdit) {
                // ОБНОВЛЯЕМ существующую категорию
                setCategories(prev =>
                    prev.map(cat => cat.id === categoryData.id ? categoryData : cat)
                );
            } else {
                // ДОБАВЛЯЕМ новую категорию в начало списка
                setCategories(prev => [categoryData, ...prev]);
            }
        }

        setTimeout(() => setSuccess(""), 3000);
    };

    const handleDeleteConfirm = async (confirm: boolean) => {
        setDeleteDialogOpen(false);
        if (confirm && categoryToDelete !== null) {
            try {
                await deleteCategory(categoryToDelete);
                setSuccess('Категория успешно удалена!');

                // УДАЛЯЕМ КАТЕГОРИЮ ИЗ СОСТОЯНИЯ БЕЗ ПЕРЕЗАГРУЗКИ
                setCategories(prevCategories =>
                    prevCategories.filter(cat => cat.id !== categoryToDelete)
                );

                setTimeout(() => setSuccess(""), 3000);
            } catch (err) {
                console.error('Error deleting category', err);
                setError('Ошибка удаления категории.');
            }
        }
        setCategoryToDelete(null);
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
                                <CategoryIcon sx={{ fontSize: 40 }} />
                                Управление категориями
                            </Typography>
                            <Typography variant="h6" color="text.secondary" sx={{ mt: 1 }}>
                                Создавайте и управляйте категориями коворкингов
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
                                label={`Всего категорий: ${categories.length}`}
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
                                Загрузка категорий...
                            </Typography>
                        </Box>
                    </Zoom>
                </Box>
            ) : (
                <>
                    {categories.length === 0 ? (
                        <Fade in={true}>
                            <Paper
                                sx={{
                                    p: 8,
                                    textAlign: 'center',
                                    borderRadius: 4,
                                    background: 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)'
                                }}
                            >
                                <CategoryIcon sx={{ fontSize: 80, color: 'text.secondary', mb: 2 }} />
                                <Typography variant="h5" color="text.secondary" gutterBottom>
                                    Категории не найдены
                                </Typography>
                                <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
                                    Создайте первую категорию для ваших коворкингов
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
                            {categories.map((category, index) => (
                                <Zoom
                                    key={category.id}
                                    in={true}
                                    style={{ transitionDelay: `${index * 100}ms` }}
                                >
                                    <Box>
                                        <AdminCategoryCard
                                            category={category}
                                            onDelete={() => handleDeleteClick(category.id)}
                                            onEdit={() => handleEditClick(category)}
                                        />
                                    </Box>
                                </Zoom>
                            ))}
                        </Box>
                    )}
                </>
            )}

            {/* Модальное окно для добавления/редактирования */}
            <CategoryModal
                open={modalOpen}
                category={editingCategory}
                onClose={handleModalClose}
                onSuccess={handleModalSuccess}
                onError={setError}
            />

            {/* Диалог подтверждения удаления */}
            <ConfirmDeleteDialog
                open={deleteDialogOpen}
                itemName={categoryToDelete ?
                    categories.find(c => c.id === categoryToDelete)?.name || 'эту категорию'
                    : 'эту категорию'}
                onClose={handleDeleteConfirm}
            />
        </Container>
    );
};

export default AdminCategoryPage;