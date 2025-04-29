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

    // Состояния для диалога подтверждения удаления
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
            <Button variant="contained" color="primary" onClick={handleBack} sx={{ mb: 2 }}>
                Back to dashboard
            </Button>
            <Typography variant="h4" align="center" gutterBottom>
                Manage Facility Categories
            </Typography>
            <Button variant="contained" color="primary" onClick={handleAdd} sx={{ mb: 2 }}>
                Add Facility Category
            </Button>

            {loading ? (
                <Typography align="center">Loading facility categories...</Typography>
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
                                No facility categories available.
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
                            facilityCategories.find(fc => fc.id === facilityCategoryToDelete)?.name || 'this facility category'
                            : 'this facility category'}
                        onClose={handleDeleteConfirm}
                    />
                </>
            )}
        </Container>
    );
};

export default AdminFacilityCategoryPage;