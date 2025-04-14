import React, { useEffect, useState } from 'react';
import { Container, Typography, Button } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { fetchFacilityTypes, deleteFacilityType } from '../../api/facilityType';
import { FacilityType } from '../../types/facilityType';
import AdminFacilityTypeCard from '../../components/AdminFacilityTypeCard';

const AdminFacilityTypePage: React.FC = () => {
    const [facilityTypes, setFacilityTypes] = useState<FacilityType[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const navigate = useNavigate();

    const loadFacilityTypes = async () => {
        setLoading(true);
        try {
            const data = await fetchFacilityTypes();
            setFacilityTypes(data);
        } catch (err) {
            console.error(err);
            setError('Failed to load facility types.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadFacilityTypes();
    }, []);

    const handleDelete = async (id: number) => {
        try {
            await deleteFacilityType(id);
            loadFacilityTypes();
        } catch (err) {
            console.error(err);
        }
    };

    const handleAdd = () => {
        navigate('/admin/facility-types/add');
    };

    return (
        <Container sx={{ mt: 4 }}>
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
                    {error && <Typography color="error">{error}</Typography>}
                    {facilityTypes.map((ft) => (
                        <AdminFacilityTypeCard key={ft.id} facilityType={ft} onDelete={handleDelete} />
                    ))}
                </>
            )}
        </Container>
    );
};

export default AdminFacilityTypePage;
