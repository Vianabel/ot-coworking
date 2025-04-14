import React from 'react';
import { Card, CardContent, CardActions, Typography, Button } from '@mui/material';
import { Category } from '../types/category';
import { useNavigate } from 'react-router-dom';

interface AdminCategoryCardProps {
    category: Category;
    onDelete: (id: number) => void;
}

const AdminCategoryCard: React.FC<AdminCategoryCardProps> = ({ category, onDelete }) => {
    const navigate = useNavigate();

    const handleEdit = () => {
        navigate(`/admin/categories/edit/${category.id}`);
    };

    const handleDelete = () => {
        if (window.confirm(`Are you sure you want to delete category "${category.name}"?`)) {
            onDelete(category.id);
        }
    };

    return (
        <Card sx={{ marginBottom: 2 }}>
            <CardContent>
                <Typography variant="h6">{category.name}</Typography>
            </CardContent>
            <CardActions>
                <Button size="small" onClick={handleEdit}>
                    Edit
                </Button>
                <Button size="small" color="error" onClick={handleDelete}>
                    Delete
                </Button>
            </CardActions>
        </Card>
    );
};

export default AdminCategoryCard;
