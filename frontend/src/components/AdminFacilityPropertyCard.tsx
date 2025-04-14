import React from 'react';
import { Card, CardContent, CardActions, Typography, Button } from '@mui/material';
import { FacilityProperty } from '../types/facilityProperty';
import { useNavigate } from 'react-router-dom';

interface AdminFacilityPropertyCardProps {
    property: FacilityProperty;
    onDelete: (id: number) => void;
    facilityTypeId: number;
}

const AdminFacilityPropertyCard: React.FC<AdminFacilityPropertyCardProps> = ({ property, onDelete }) => {
    const navigate = useNavigate();

    const handleEdit = () => {
        navigate(`/admin/facility-properties/edit/${property.id}`);
    };

    const handleDelete = () => {
        if (window.confirm(`Are you sure you want to delete property "${property.name}"?`)) {
            onDelete(property.id);
        }
    };

    return (
        <Card sx={{ mb: 1 }}>
            <CardContent>
                <Typography variant="subtitle1">{property.name}</Typography>
                <Typography variant="body2">Value: {property.value}</Typography>
            </CardContent>
            <CardActions>
                <Button size="small" onClick={handleEdit}>Edit</Button>
                <Button size="small" color="error" onClick={handleDelete}>Delete</Button>
            </CardActions>
        </Card>
    );
};

export default AdminFacilityPropertyCard;
