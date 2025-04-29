import React, { useEffect, useState } from 'react';
import {
    Container,
    Typography,
    Button,
    Box
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { fetchFacilityTypes, deleteFacilityType } from '../../api/facilityType';
import { FacilityType } from '../../types/facilityType';
import AdminFacilityTypeCard from '../../components/AdminFacilityTypeCard';
import ConfirmDeleteDialog from '../../components/ConfirmDeleteDialog';

const AdminFacilityTypePage: React.FC = () => {
    const [facilityTypes, setFacilityTypes] = useState<FacilityType[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const navigate = useNavigate();

    // Состояния для диалога подтверждения удаления
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [facilityTypeToDelete, setFacilityTypeToDelete] = useState<FacilityType | null>(null);

    const loadFacilityTypes = async () => {
        setLoading(true);
        try {
            const data = await fetchFacilityTypes();
            setFacilityTypes(data);
        } catch (err) {
            console.error('Error fetching facility types', err);
            setError('Failed to load facility types.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadFacilityTypes();
    }, []);

    const handleDeleteClick = (facilityType: FacilityType) => {
        setFacilityTypeToDelete(facilityType);
        setDeleteDialogOpen(true);
    };

    const handleDeleteConfirm = async (confirm: boolean) => {
        setDeleteDialogOpen(false);
        if (confirm && facilityTypeToDelete !== null) {
            try {
                await deleteFacilityType(facilityTypeToDelete.id);
                await loadFacilityTypes();
            } catch (err) {
                console.error('Error deleting facility type', err);
                setError('Failed to delete facility type.');
            }
        }
        setFacilityTypeToDelete(null);
    };

    const handleAdd = () => {
        navigate('/admin/facility-types/add');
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
                Manage Facility Types
            </Typography>
            <Button variant="contained" color="primary" onClick={handleAdd} sx={{ mb: 2 }}>
                Add Facility Type
            </Button>

            {loading ? (
                <Typography align="center">Loading facility types...</Typography>
            ) : (
                <>
                    {error && <Typography color="error" align="center">{error}</Typography>}
                    <Box sx={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))',
                        gap: '16px',
                        width: '100%'
                    }}>
                        {facilityTypes.length === 0 ? (
                            <Typography align="center" gridColumn="1/-1">
                                No facility types available.
                            </Typography>
                        ) : (
                            facilityTypes.map((ft) => (
                                <AdminFacilityTypeCard
                                    key={ft.id}
                                    facilityType={ft}
                                    onDelete={() => handleDeleteClick(ft)}
                                />
                            ))
                        )}
                    </Box>

                    <ConfirmDeleteDialog
                        open={deleteDialogOpen}
                        itemName={facilityTypeToDelete ?
                            `facility type "${facilityTypeToDelete.id}"` :
                            'this facility type'}
                        onClose={handleDeleteConfirm}
                    />
                </>
            )}
        </Container>
    );
};

export default AdminFacilityTypePage;