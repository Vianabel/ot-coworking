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
        if (window.confirm(`Are you sure you want to delete location at "${location.addres}"?`)) {
            onDelete(location.id);
        }
    };

    return (
        <Card sx={{ mb: 2 }}>
            <CardContent>
                <Typography variant="h6">
                    {location.addres}
                </Typography>
                <Typography variant="body2">
                    Latitude: {location.latitude}, Longitude: {location.longitude}
                </Typography>
            </CardContent>
            <CardActions>
                <Button size="small" onClick={handleEdit} color="primary">Edit</Button>
                <Button size="small" onClick={handleDelete} color="error">Delete</Button>
            </CardActions>
        </Card>
    );
};

export default AdminLocationCard;
