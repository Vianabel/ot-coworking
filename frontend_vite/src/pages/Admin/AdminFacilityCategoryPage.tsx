import React, { useEffect, useState } from 'react';
import { Container, Typography, Button } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { fetchFacilityCategories, deleteFacilityCategory } from '../../api/facilityCategory';
import { FacilityCategory } from '../../types/facilityCategory';
import AdminFacilityCategoryCard from '../../components/AdminFacilityCategoryCard';
import ConfirmDeleteDialog from '../../components/ConfirmDeleteDialog';

const AdminFacilityCategoryPage: React.FC = () => {
    const [facilityCategories, setFacilityCategories] = useState<FacilityCategory[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const navigate = useNavigate();

    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [facilityCategoryToDelete, setFacilityCategoryToDelete] = useState<number | null>(null);

    const loadFacilityCategories = async () => {
        setLoading(true);
        try {
            const data = await fetchFacilityCategories();
            setFacilityCategories(data);
        } catch (err) {
            console.error('Error fetching facility categories', err);
            setError('Failed to load facility categories.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadFacilityCategories();
    }, []);

    const handleDeleteClick = (id: number) => {
        setFacilityCategoryToDelete(id);
        setDeleteDialogOpen(true);
    };

    const handleDeleteConfirm = async (confirm: boolean) => {
        setDeleteDialogOpen(false);
        if (confirm && facilityCategoryToDelete !== null) {
            try {
                await deleteFacilityCategory(facilityCategoryToDelete);
                await loadFacilityCategories();
            } catch (err) {
                console.error('Error deleting facility category', err);
                setError('Failed to delete facility category.');
            }
        }
        setFacilityCategoryToDelete(null);
    };

    const handleAdd = () => {
        navigate('/admin/facility-categories/add');
    };

    const handleBack = () => {
        navigate('/admin/dashboard');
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
                Вернуться назад
            </Button>
            <Typography variant="h4" align="center" gutterBottom>
                Управление категориями оборудования
            </Typography>
            <Button variant="contained" color="success" onClick={handleAdd} sx={{ mb: 2 }}>
                Добавить категорию оборудования
            </Button>

            {loading ? (
                <Typography align="center">Загрузка категорий оборудования...</Typography>
            ) : (
                <>
                    {error && <Typography color="error" align="center">{error}</Typography>}
                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))',
                        gap: '16px',
                        width: '100%'
                    }}>
                        {facilityCategories.length === 0 ? (
                            <Typography align="center" gridColumn="1/-1">
                                Не найдено категорий оборудования.
                            </Typography>
                        ) : (
                            facilityCategories.map((fc) => (
                                <AdminFacilityCategoryCard
                                    key={fc.id}
                                    facilityCategory={fc}
                                    onDelete={() => handleDeleteClick(fc.id)}
                                />
                            ))
                        )}
                    </div>

                    <ConfirmDeleteDialog
                        open={deleteDialogOpen}
                        itemName={facilityCategoryToDelete ?
                            facilityCategories.find(fc => fc.id === facilityCategoryToDelete)?.name || 'эту категорию оборудования'
                            : 'эту категорию оборудования'}
                        onClose={handleDeleteConfirm}
                    />
                </>
            )}
        </Container>
    );
};

export default AdminFacilityCategoryPage;