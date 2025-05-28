import React, { useEffect, useState } from 'react';
import { Container, Typography, Button } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { fetchCategories, deleteCategory } from '../../api/category';
import { Category } from '../../types/category';
import AdminCategoryCard from '../../components/AdminCategoryCard';
import ConfirmDeleteDialog from '../../components/ConfirmDeleteDialog';

const AdminCategoryPage: React.FC = () => {
    const [categories, setCategories] = useState<Category[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const navigate = useNavigate();

    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [categoryToDelete, setCategoryToDelete] = useState<number | null>(null);

    const loadCategories = async () => {
        setLoading(true);
        try {
            const data = await fetchCategories();
            setCategories(data);
        } catch (err) {
            console.error('Error fetching categories', err);
            setError('Failed to load categories.');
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

    const handleDeleteConfirm = async (confirm: boolean) => {
        setDeleteDialogOpen(false);
        if (confirm && categoryToDelete !== null) {
            try {
                await deleteCategory(categoryToDelete);
                await loadCategories();
            } catch (err) {
                console.error('Error deleting category', err);
                setError('Failed to delete category.');
            }
        }
        setCategoryToDelete(null);
    };

    const handleAdd = () => {
        navigate('/admin/categories/add');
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
                Управление категориями
            </Typography>
            <Button variant="contained" color="success" onClick={handleAdd} sx={{ mb: 2 }}>
                Добавить категорию
            </Button>

            {loading ? (
                <Typography align="center">Загрузка категорий...</Typography>
            ) : (
                <>
                    {error && <Typography color="error">{error}</Typography>}
                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))',
                        gap: '16px',
                        width: '100%'
                    }}>
                        {categories.map((category) => (
                            <AdminCategoryCard
                                key={category.id}
                                category={category}
                                onDelete={() => handleDeleteClick(category.id)}
                            />
                        ))}
                    </div>

                    <ConfirmDeleteDialog
                        open={deleteDialogOpen}
                        itemName={categoryToDelete ?
                            categories.find(c => c.id === categoryToDelete)?.name || 'эту категорию'
                            : 'эту категорию'}
                        onClose={handleDeleteConfirm}
                    />
                </>
            )}
        </Container>
    );
};

export default AdminCategoryPage;