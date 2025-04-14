import React, { useEffect, useState } from 'react';
import { Container, Typography, Button, Paper } from '@mui/material';
import { useParams, useNavigate } from 'react-router-dom';
import { fetchFacilityTypeById } from '../../api/facilityType';
import { fetchPropertiesByFacilityType, deleteFacilityProperty } from '../../api/facilityProperty';
import { FacilityType } from '../../types/facilityType';
import { FacilityProperty } from '../../types/facilityProperty';
import AdminFacilityPropertyCard from '../../components/AdminFacilityPropertyCard';

const AdminFacilityTypeDetailPage: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const facilityTypeId = Number(id);
    const navigate = useNavigate();
    const [facilityType, setFacilityType] = useState<FacilityType | null>(null);
    const [properties, setProperties] = useState<FacilityProperty[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const loadFacilityTypeDetails = async () => {
        setLoading(true);
        try {
            const ft = await fetchFacilityTypeById(facilityTypeId);
            setFacilityType(ft);
            const props = await fetchPropertiesByFacilityType(facilityTypeId);
            setProperties(props);
        } catch (err) {
            console.error(err);
            setError('Failed to load facility type details or properties.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (!isNaN(facilityTypeId)) {
            loadFacilityTypeDetails();
        }
    }, [facilityTypeId]);

    const handleDeleteProperty = async (propertyId: number) => {
        try {
            await deleteFacilityProperty(propertyId);
            loadFacilityTypeDetails();
        } catch (err) {
            console.error(err);
        }
    };

    const handleAddProperty = () => {
        navigate(`/admin/facility-properties/add/${facilityTypeId}`);
    };

    return (
        <Container sx={{ mt: 4 }}>
            <Typography variant="h4" align="center" gutterBottom>
                Facility Type Details
            </Typography>
            {loading ? (
                <Typography align="center">Loading details...</Typography>
            ) : facilityType ? (
                <Paper sx={{ p: 4, mb: 4 }}>
                    <Typography variant="h6">Facility Type ID: {facilityType.id}</Typography>
                    <Typography variant="body1">
                        Facility Category ID: {facilityType.facilityCategoryId}
                    </Typography>
                </Paper>
            ) : (
                <Typography align="center">Facility Type not found.</Typography>
            )}
            <Typography variant="h5" gutterBottom>
                Properties
            </Typography>
            <Button variant="contained" onClick={handleAddProperty} sx={{ mb: 2 }}>
                Add Property
            </Button>
            {properties.map((prop) => (
                <AdminFacilityPropertyCard
                    key={prop.id}
                    property={prop}
                    facilityTypeId={facilityTypeId}
                    onDelete={handleDeleteProperty}
                />
            ))}
            {error && <Typography color="error">{error}</Typography>}
        </Container>
    );
};

export default AdminFacilityTypeDetailPage;
