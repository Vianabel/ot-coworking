import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardActions, Typography, Button } from '@mui/material';
import { FacilityType } from '../types/facilityType';
import { useNavigate } from 'react-router-dom';
import { fetchFacilityCategoryById } from '../api/facilityCategory';
import { FacilityCategory } from '../types/facilityCategory';

interface AdminFacilityTypeCardProps {
    facilityType: FacilityType;
    onDelete: () => void;
}

const AdminFacilityTypeCard: React.FC<AdminFacilityTypeCardProps> = ({ facilityType, onDelete }) => {
    const navigate = useNavigate();
    const [category, setCategory] = useState<FacilityCategory | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loadCategory = async () => {
            try {
                const data = await fetchFacilityCategoryById(facilityType.facilityCategoryId);
                setCategory(data);
            } catch (err) {
                console.error('Ошибка загрузка категорий оборудования', err);
            } finally {
                setLoading(false);
            }
        };

        loadCategory();
    }, [facilityType.facilityCategoryId]);

    const handleEdit = () => {
        navigate(`/admin/facility-types/edit/${facilityType.id}`);
    };

    const handleManageProperties = () => {
        navigate(`/admin/facility-types/${facilityType.id}`);
    };

    return (
        <Card sx={{ mb: 2, height: '100%' }}>
            <CardContent>
                <Typography variant="subtitle1">Номер типа оборудования: {facilityType.id}</Typography>
                {loading ? (
                    <Typography variant="body2">Загрузка типов оборудования...</Typography>
                ) : (
                    <Typography variant="body2">
                        Категория: {category?.name || 'Неизвестная категория'}
                    </Typography>
                )}
            </CardContent>
            <CardActions>
                <Button size="small" onClick={handleEdit} color="primary">Изменить</Button>
                <Button size="small" onClick={handleManageProperties} color="inherit" >Свойства</Button>
                <Button
                    size="small"
                    color="error"
                    onClick={onDelete}
                >
                    Удалить
                </Button>
            </CardActions>
        </Card>
    );
};

export default AdminFacilityTypeCard;