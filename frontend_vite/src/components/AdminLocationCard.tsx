import React from 'react';
import { Card, CardContent, Typography, CardActions, Button } from '@mui/material';
import { Location } from '../types/location';
import { useNavigate } from 'react-router-dom';

interface AdminLocationCardProps {
    location: Location;
    onDelete: (id: number) => void;
}

const AdminLocationCard: React.FC<AdminLocationCardProps> = ({ location, onDelete }) => {
    const navigate = useNavigate();

    const handleEdit = () => {
        navigate(`/admin/locations/edit/${location.id}`);
    };

    const handleDelete = () => {
        onDelete(location.id);
    };

    return (
        <Card sx={{ mb: 2 }}>
            <CardContent>
                <Typography variant="h6">
                    {location.country}, {location.city}, {location.street}
                </Typography>
                <Typography variant="body2">
                    {location.addres}
                </Typography>
                <Typography variant="caption" color="textSecondary">
                    Координаты: {location.latitude.toFixed(6)}, {location.longitude.toFixed(6)}
                </Typography>
            </CardContent>
            <CardActions>
                <Button size="small" onClick={handleEdit} color="primary">Изменить</Button>
                <Button size="small" onClick={handleDelete} color="error">Удалить</Button>
            </CardActions>
        </Card>
    );
};

export default AdminLocationCard;