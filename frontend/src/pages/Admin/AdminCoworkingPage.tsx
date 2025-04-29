import React, { useEffect, useState } from 'react';
import { Container, Typography, Button } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { fetchCoworkings, deleteCoworking } from '../../api/coworking';
import { Coworking } from '../../types/coworking';
import AdminCoworkingCard from '../../components/AdminCoworkingCard';

const AdminCoworkingPage: React.FC = () => {
    const [coworkings, setCoworkings] = useState<Coworking[]>([]);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    const loadCoworkings = async () => {
        setLoading(true);
        try {
            const data = await fetchCoworkings();
            setCoworkings(data);
            console.log(coworkings)
        } catch (err) {
            console.error('Error fetching coworkings', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadCoworkings();
    }, []);

    const handleDelete = async (id: number) => {
        try {
            await deleteCoworking(id);
            loadCoworkings();
        } catch (err) {
            console.error('Error deleting coworking', err);
        }
    };

    const handleAddCoworking = () => {
        navigate('/admin/coworkings/add');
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
                Manage Coworkings
            </Typography>
            <Button variant="contained" color="primary" onClick={handleAddCoworking} sx={{ mb: 2 }}>
                Add Coworking
            </Button>
            {loading ? (
                <Typography align="center">Loading coworkings...</Typography>
            ) : (
                <div
                    style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
                        gap: '16px',
                    }}
                >
                    {coworkings.map((cw) => (
                        <AdminCoworkingCard key={cw.id} coworking={cw} onDelete={handleDelete} />
                    ))}
                </div>
            )}
        </Container>
    );
};

export default AdminCoworkingPage;
