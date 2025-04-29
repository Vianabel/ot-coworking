import React, { useEffect, useState } from 'react';
import {
    Container,
    Typography,
    Button,
    Box
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { fetchLocations, deleteLocation } from '../../api/location';
import { Location } from '../../types/location';
import AdminLocationCard from '../../components/AdminLocationCard';
import ConfirmDeleteDialog from '../../components/ConfirmDeleteDialog';

const AdminLocationPage: React.FC = () => {
    const [locations, setLocations] = useState<Location[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const navigate = useNavigate();

    // Состояния для диалога подтверждения удаления
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [locationToDelete, setLocationToDelete] = useState<number | null>(null);

    const loadLocations = async () => {
        setLoading(true);
        try {
            const data = await fetchLocations();
            setLocations(data);
        } catch (err) {
            console.error('Error fetching locations', err);
            setError('Failed to load locations.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadLocations();
    }, []);

    const handleDeleteClick = (id: number) => {
        setLocationToDelete(id);
        setDeleteDialogOpen(true);
    };

    const handleDeleteConfirm = async (confirm: boolean) => {
        setDeleteDialogOpen(false);
        if (confirm && locationToDelete !== null) {
            try {
                await deleteLocation(locationToDelete);
                await loadLocations();
            } catch (err) {
                console.error('Error deleting location', err);
                setError('Failed to delete location.');
            }
        }
        setLocationToDelete(null);
    };

    const handleAdd = () => {
        navigate('/admin/locations/add');
    };

    const handleBack = () =>{
        navigate('/admin/dashboard');
    }

    return (
        <Container sx={{ mt: 4 }}>
            <Button variant="contained" color="primary" onClick={handleBack} sx={{ mb: 2 }}>
                Back to dashboard
            </Button>
            <Typography variant="h4" align="center" gutterBottom>
                Manage Locations
            </Typography>
            <Box textAlign="center" mb={2}>
                <Button variant="contained" color="primary" onClick={handleAdd}>
                    Add Location
                </Button>
            </Box>

            {loading ? (
                <Typography align="center">Loading locations...</Typography>
            ) : (
                <>
                    {error && <Typography color="error" align="center">{error}</Typography>}
                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))',
                        gap: '16px',
                        width: '100%'
                    }}>
                        {locations.length === 0 ? (
                            <Typography align="center" gridColumn="1/-1">
                                No locations available.
                            </Typography>
                        ) : (
                            locations.map((location) => (
                                <AdminLocationCard
                                    key={location.id}
                                    location={location}
                                    onDelete={() => handleDeleteClick(location.id)}
                                />
                            ))
                        )}
                    </div>

                    <ConfirmDeleteDialog
                        open={deleteDialogOpen}
                        itemName={locationToDelete ?
                            locations.find(l => l.id === locationToDelete)?.addres || 'this location'
                            : 'this location'}
                        onClose={handleDeleteConfirm}
                    />
                </>
            )}
        </Container>
    );
};

export default AdminLocationPage;