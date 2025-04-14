import React, { useEffect, useState } from 'react';
import { Container, Typography, Button } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { fetchCategories, deleteCategory } from '../../api/category';
import { Category } from '../../types/category';
import AdminCategoryCard from '../../components/AdminCategoryCard';

const AdminCategoryPage: React.FC = () => {
    const [categories, setCategories] = useState<Category[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const navigate = useNavigate();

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

    const handleDelete = async (id: number) => {
        try {
            await deleteCategory(id);
            loadCategories();
        } catch (err) {
            console.error('Error deleting category', err);
        }
    };

    const handleAdd = () => {
        navigate('/admin/categories/add');
    };

    const navigateToDashboard = () =>{//TODO:украсть от сюда
        navigate('/admin/dashboard')
    };

    return (
        <Container sx={{ mt: 4 }}>
            <Button variant="contained" color="primary" onClick={navigateToDashboard}>
                Go to dashboard
            </Button>
            <Typography variant="h4" align="center" gutterBottom>
                Manage Categories
            </Typography>
            <Button variant="contained" color="primary" onClick={handleAdd} sx={{ mb: 2 }}>
                Add Category
            </Button>
            {loading ? (
                <Typography align="center">Loading categories...</Typography>
            ) : (
                <>
                    {error && <Typography color="error">{error}</Typography>}
                    {categories.map((category) => (
                        <AdminCategoryCard key={category.id} category={category} onDelete={handleDelete} />
                    ))}
                </>
            )}
        </Container>
    );
};

export default AdminCategoryPage;
