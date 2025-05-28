import React, { useEffect, useState } from 'react';
import { Container, Typography, Button, Box } from '@mui/material';
import { useNavigate, useParams } from 'react-router-dom';
import AdminFacilityCard from '../../components/AdminFacilityCard';
import { fetchCoworkingFacilities, addFacilityToCoworking, updateFacilityQuantity, deleteFacilityFromCoworking } from '../../api/facilityType';
import { CoworkingFacility } from '../../types/facilityType';
import AddFacilityDialog from '../../components/AddFacilityDialog';

const AdminCoworkingFacilityPage: React.FC = () => {
    const { coworkingId } = useParams<{ coworkingId: string }>();
    const navigate = useNavigate();
    const [facilities, setFacilities] = useState<CoworkingFacility[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [addDialogOpen, setAddDialogOpen] = useState(false);

    const loadFacilities = async () => {
        try {
            const data = await fetchCoworkingFacilities(Number(coworkingId));
            setFacilities(data);
        } catch (err) {
            console.error('Error loading facilities:', err);
            setError('Failed to load facilities');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadFacilities();
    }, [coworkingId]);

    const handleAddFacility = async (facilityTypeId: number, quantity: number) => {
        try {
            await addFacilityToCoworking({
                coworkingId: Number(coworkingId),
                facilityTypeId,
                quantity
            });
            await loadFacilities();
        } catch (err) {
            setError('Failed to add facility');
        }
    };



    const handleUpdateQuantity = async (data: { facilityTypeId: number, newQuantity: number }) => {
        try {
            await updateFacilityQuantity({
                coworkingId: Number(coworkingId),
                facilityTypeId: data.facilityTypeId,
                newQuantity: data.newQuantity
            });
            await loadFacilities();
        } catch (err) {
            setError('Failed to update quantity');
        }
    };

    const handleDelete = async (facilityTypeId: number) => {
        try {
            await deleteFacilityFromCoworking(Number(coworkingId), facilityTypeId);
            await loadFacilities();
        } catch (err) {
            setError('Failed to delete facility');
        }
    };

    return (
        <Container sx={{ mt: 4 }}>
            <Button variant="contained" onClick={() => navigate(-1)} sx={{
                mb: 2,
                backgroundColor: '#6c757d',
                '&:hover': { backgroundColor: '#5a6268' }
            }} >
                Вернуться назад
            </Button>

            <Typography variant="h4" align="center" gutterBottom>
                Управление оборудованием коворкинга
            </Typography>

            <Button
                variant="contained"
                onClick={() => setAddDialogOpen(true)}
                sx={{ mb: 3 }}
                color="success"
            >
                Добавить оборудование
            </Button>

            {loading ? (
                <Typography>Loading...</Typography>
            ) : error ? (
                <Typography color="error">{error}</Typography>
            ) : facilities.length === 0 ? (
                <Typography>Оборудование не добавлено</Typography>
            ) : (
                <Box sx={{ display: 'grid', gap: 2 }}>
                    {facilities.map(facility => (
                        <AdminFacilityCard
                            key={facility.id}
                            facility={facility}
                            onUpdate={handleUpdateQuantity}
                            onDelete={handleDelete}
                        />
                    ))}
                </Box>
            )}

            <AddFacilityDialog
                open={addDialogOpen}
                onClose={() => setAddDialogOpen(false)}
                onAdd={handleAddFacility}
            />
        </Container>
    );
};

export default AdminCoworkingFacilityPage;