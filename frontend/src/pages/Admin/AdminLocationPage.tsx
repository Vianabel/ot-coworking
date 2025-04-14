import React, { useEffect, useState } from 'react';
import { Container, Typography, Button, Box } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { fetchLocations, deleteLocation } from '../../api/location';
import { Location } from '../../types/location';
import AdminLocationCard from '../../components/AdminLocationCard';

const AdminLocationPage: React.FC = () => {
    const [locations, setLocations] = useState<Location[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string>('');

    const navigate = useNavigate();

    const loadLocations = async () => {
        setLoading(true);
        try {
            const data = await fetchLocations();
            setLocations(data);
        } catch (err) {
            console.error('Error fetching locations:', err);
            setError('Failed to load locations.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadLocations();
    }, []);

    const handleDelete = async (id: number) => {
        try {
            await deleteLocation(id);
            loadLocations();
        } catch (err) {
            console.error('Error deleting location:', err);
        }
    };

    const handleAdd = () => {
        navigate('/admin/locations/add');
    };

    return (
        <Container sx={{ mt: 4 }}>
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
            ) : error ? (
                <Typography color="error" align="center">{error}</Typography>
            ) : locations.length === 0 ? (
                <Typography align="center">No locations available.</Typography>
            ) : (
                locations.map((loc) => (
                    <AdminLocationCard key={loc.id} location={loc} onDelete={handleDelete} />
                ))
            )}
        </Container>
    );
};

export default AdminLocationPage;
