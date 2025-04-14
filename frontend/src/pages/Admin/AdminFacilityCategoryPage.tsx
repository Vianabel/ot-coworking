import React, { useEffect, useState } from 'react';
import { Container, Typography, Button } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { fetchFacilityCategories, deleteFacilityCategory } from '../../api/facilityCategory';
import { FacilityCategory } from '../../types/facilityCategory';
import AdminFacilityCategoryCard from '../../components/AdminFacilityCategoryCard';

const AdminFacilityCategoryPage: React.FC = () => {
    const [facilityCategories, setFacilityCategories] = useState<FacilityCategory[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const navigate = useNavigate();

    const loadFacilityCategories = async () => {
        setLoading(true);
        try {
            const data = await fetchFacilityCategories();
            setFacilityCategories(data);
        } catch (err) {
            console.error('Error fetching facility categories:', err);
            setError('Failed to load facility categories.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadFacilityCategories();
    }, []);

    const handleDelete = async (id: number) => {
        try {
            await deleteFacilityCategory(id);
            loadFacilityCategories();
        } catch (err) {
            console.error('Error deleting facility category', err);
        }
    };

    const handleAdd = () => {
        navigate('/admin/facility-categories/add');
    };

    return (
        <Container sx={{ mt: 4 }}>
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
                    {error && <Typography color="error">{error}</Typography>}
                    {facilityCategories.map((fc) => (
                        <AdminFacilityCategoryCard
                            key={fc.id}
                            facilityCategory={fc}
                            onDelete={handleDelete}
                        />
                    ))}
                </>
            )}
        </Container>
    );
};

export default AdminFacilityCategoryPage;
