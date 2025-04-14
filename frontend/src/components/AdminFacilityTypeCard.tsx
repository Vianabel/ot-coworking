import React from 'react';
import { Card, CardContent, CardActions, Typography, Button } from '@mui/material';
import { FacilityType } from '../types/facilityType';
import { useNavigate } from 'react-router-dom';

interface AdminFacilityTypeCardProps {
    facilityType: FacilityType;
    onDelete: (id: number) => void;
}

const AdminFacilityTypeCard: React.FC<AdminFacilityTypeCardProps> = ({ facilityType, onDelete }) => {
    const navigate = useNavigate();

    const handleEdit = () => {
        navigate(`/admin/facility-types/edit/${facilityType.id}`);
    };

    const handleManageProperties = () => {
        navigate(`/admin/facility-types/${facilityType.id}`);
    };

    const handleDelete = () => {
        if (window.confirm('Are you sure you want to delete this facility type?')) {
            onDelete(facilityType.id);
        }
    };

    return (
        <Card sx={{ mb: 2 }}>
            <CardContent>
                <Typography variant="subtitle1">Facility Type ID: {facilityType.id}</Typography>
                <Typography variant="body2">Facility Category ID: {facilityType.facilityCategoryId}</Typography>
            </CardContent>
            <CardActions>
                <Button size="small" onClick={handleEdit}>Edit</Button>
                <Button size="small" onClick={handleManageProperties}>Manage Properties</Button>
                <Button size="small" color="error" onClick={handleDelete}>Delete</Button>
            </CardActions>
        </Card>
    );
};

export default AdminFacilityTypeCard;
