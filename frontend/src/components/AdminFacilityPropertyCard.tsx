import React from 'react';
import { Card, CardContent, CardActions, Typography, Button } from '@mui/material';
import { FacilityProperty } from '../types/facilityProperty';
import {useNavigate} from "react-router-dom";

interface AdminFacilityPropertyCardProps {
    property: FacilityProperty;
    onDelete: () => void;
    facilityTypeId: number;
}

const AdminFacilityPropertyCard: React.FC<AdminFacilityPropertyCardProps> = ({
                                                                                 property,
                                                                                 onDelete,
                                                                                 facilityTypeId
                                                                             }) => {
    const navigate = useNavigate();

    const handleEdit = () => {
        navigate(`/admin/facility-properties/edit/${facilityTypeId}/${property.id}`);
    };

    return (
        <Card sx={{ mb: 1 }}>
            <CardContent>
                <Typography variant="subtitle1">Свойство: {property.name}</Typography>
                <Typography variant="body2">Значение: {property.value}</Typography>
            </CardContent>
            <CardActions>
                <Button size="small" onClick={handleEdit}>Изменить</Button>
                <Button size="small" color="error" onClick={onDelete}>Удалить</Button>
            </CardActions>
        </Card>
    );
};

export default AdminFacilityPropertyCard;