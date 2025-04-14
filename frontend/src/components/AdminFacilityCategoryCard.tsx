import React from 'react';
import { Card, CardContent, CardActions, Typography, Button } from '@mui/material';
import { FacilityCategory } from '../types/facilityCategory';
import { useNavigate } from 'react-router-dom';

interface AdminFacilityCategoryCardProps {
    facilityCategory: FacilityCategory;
    onDelete: (id: number) => void;
}

const AdminFacilityCategoryCard: React.FC<AdminFacilityCategoryCardProps> = ({ facilityCategory, onDelete }) => {
    const navigate = useNavigate();

    const handleEdit = () => {
        navigate(`/admin/facility-categories/edit/${facilityCategory.id}`);
    };

    const handleDelete = () => {
        if (window.confirm(`Are you sure you want to delete category "${facilityCategory.name}"?`)) {
            onDelete(facilityCategory.id);
        }
    };

    return (
        <Card sx={{ mb: 2 }}>
            <CardContent>
                <Typography variant="h6">{facilityCategory.name}</Typography>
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

export default AdminFacilityCategoryCard;
