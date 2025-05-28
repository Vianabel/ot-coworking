import React, { useEffect, useState } from 'react';
import { Container, Typography, Button, Paper } from '@mui/material';
import { useParams, useNavigate } from 'react-router-dom';
import { fetchFacilityTypeById } from '../../api/facilityType';
import { fetchPropertiesByFacilityType, deleteFacilityProperty } from '../../api/facilityProperty';
import { fetchFacilityCategoryById } from '../../api/facilityCategory';
import { FacilityType } from '../../types/facilityType';
import { FacilityProperty } from '../../types/facilityProperty';
import { FacilityCategory } from '../../types/facilityCategory';
import AdminFacilityPropertyCard from '../../components/AdminFacilityPropertyCard';
import ConfirmDeleteDialog from '../../components/ConfirmDeleteDialog';

const AdminFacilityTypeDetailPage: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const facilityTypeId = Number(id);
    const navigate = useNavigate();
    const [facilityType, setFacilityType] = useState<FacilityType | null>(null);
    const [category, setCategory] = useState<FacilityCategory | null>(null);
    const [properties, setProperties] = useState<FacilityProperty[]>([]);
    const [loading, setLoading] = useState(true);
    const [categoryLoading, setCategoryLoading] = useState(false);
    const [error, setError] = useState('');
    const [propertiesError, setPropertiesError] = useState('');

    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [propertyToDelete, setPropertyToDelete] = useState<FacilityProperty | null>(null);

    const loadFacilityTypeDetails = async () => {
        setLoading(true);
        setError('');
        setPropertiesError('');
        try {
            const response = await fetchFacilityTypeById(facilityTypeId);
            const ft = Array.isArray(response) ? response[0] : response;

            if (!ft) {
                throw new Error('Facility type not found');
            }

            setFacilityType(ft);

            if (ft.facilityCategoryId !== undefined) {
                setCategoryLoading(true);
                try {
                    const cat = await fetchFacilityCategoryById(ft.facilityCategoryId);
                    setCategory(cat);
                } catch (err) {
                    console.error('Failed to load category', err);
                    setError('Failed to load category details.');
                } finally {
                    setCategoryLoading(false);
                }
            }

            try {
                const props = await fetchPropertiesByFacilityType(facilityTypeId);
                setProperties(props);
            } catch (err) {
                console.error('Failed to load properties', err);
                setPropertiesError('Failed to load properties.');
                setProperties([]);
            }
        } catch (err) {
            console.error(err);
            setError(err instanceof Error ? err.message : 'Failed to load facility type details.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (!isNaN(facilityTypeId)) {
            loadFacilityTypeDetails();
        } else {
            setError('Invalid facility type ID');
            setLoading(false);
        }
    }, [facilityTypeId]);

    const handleDeleteClick = (property: FacilityProperty) => {
        setPropertyToDelete(property);
        setDeleteDialogOpen(true);
    };

    const handleDeleteConfirm = async (confirm: boolean) => {
        setDeleteDialogOpen(false);
        if (confirm && propertyToDelete) {
            try {
                await deleteFacilityProperty(propertyToDelete.id);
                await loadFacilityTypeDetails();
            } catch (err) {
                console.error(err);
                setError('Failed to delete property.');
            }
        }
        setPropertyToDelete(null);
    };

    const handleAddProperty = () => {
        navigate(`/admin/facility-properties/add/${facilityTypeId}`);
    };

    const handleBack = () => {
        navigate('/admin/facility-types');
    };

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
                Вернуться к типам оборудования
            </Button>
            <Typography variant="h4" align="center" gutterBottom>
                Детали типа оборудования
            </Typography>

            {error && <Typography color="error" sx={{ mb: 2 }}>{error}</Typography>}

            {loading ? (
                <Typography align="center">Loading details...</Typography>
            ) : facilityType ? (
                <>
                    <Paper sx={{ p: 4, mb: 4 }}>
                        <Typography variant="h6">Номер типа оборудования: {facilityType.id}</Typography>
                        {facilityType.facilityCategoryId !== undefined ? (
                            categoryLoading ? (
                                <Typography variant="body1">Загрузка категорий...</Typography>
                            ) : (
                                <Typography variant="body1">
                                    Категория: {category?.name || 'Unknown category'}
                                </Typography>
                            )
                        ) : (
                            <Typography variant="body1">No category assigned</Typography>
                        )}
                    </Paper>

                    <Typography variant="h5" gutterBottom>
                        Свойства
                    </Typography>
                    <Button variant="contained" color="success" onClick={handleAddProperty} sx={{ mb: 2 }}>
                        Добавить свойство
                    </Button>

                    {propertiesError && (
                        <Typography color="error" sx={{ mb: 2 }}>
                            {propertiesError}
                        </Typography>
                    )}

                    {properties.length > 0 ? (
                        properties.map((prop) => (
                            <AdminFacilityPropertyCard
                                key={prop.id}
                                property={prop}
                                facilityTypeId={facilityTypeId}
                                onDelete={() => handleDeleteClick(prop)}
                            />
                        ))
                    ) : (
                        <Typography variant="body1" sx={{ mb: 2 }}>
                            Не найдено свойств для этого типа оборудования.
                        </Typography>
                    )}

                    <ConfirmDeleteDialog
                        open={deleteDialogOpen}
                        itemName={propertyToDelete?.name || 'это свойство'}
                        onClose={handleDeleteConfirm}
                    />
                </>
            ) : (
                <Typography align="center">Типов оборудования не найдено.</Typography>
            )}
        </Container>
    );
};

export default AdminFacilityTypeDetailPage;