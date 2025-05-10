import React, { useEffect, useState } from 'react';
import { fetchCoworkings, fetchAllCoworkings } from '../../api/coworking';
import CoworkingCard from '../../components/CoworkingCard';
import CoworkingSearchBar from '../../components/CoworkingSearchBar';
import CoworkingFilters from '../../components/CoworkingFilters';
import { Coworking } from '../../types/coworking';

import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';

const CoworkingPage: React.FC = () => {
    const [coworkings, setCoworkings] = useState<Coworking[]>([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [minCapacity, setMinCapacity] = useState<number | ''>('');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loadCoworkings = async () => {
            setLoading(true);
            try {
                const response = await fetchAllCoworkings();
                setCoworkings(Array.isArray(response) ? response : []);
            } catch (error) {
                console.error('Error fetching coworkings:', error);
                setCoworkings([]);
            } finally {
                setLoading(false);
            }
        };

        loadCoworkings();
    }, []);

    const filteredCoworkings = coworkings.filter((cw) => {
        const matchesSearch = cw.name.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesCapacity = minCapacity === '' || cw.capacity >= minCapacity;
        return matchesSearch && matchesCapacity;
    });

    return (
        <Container maxWidth="lg" sx={{ mt: 4 }}>
            <Typography variant="h4" gutterBottom align="center">
                Coworkings
            </Typography>

            <CoworkingSearchBar searchTerm={searchTerm} onSearchTermChange={setSearchTerm} />
            <CoworkingFilters minCapacity={minCapacity} onMinCapacityChange={setMinCapacity} />
            {loading ? (
                <Typography align="center">Loading coworkings...</Typography>
            ) : (
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
                    gap: '16px',
                    width: '100%'
                }}>
                    {filteredCoworkings.map((cw) => (
                        <div key={cw.id}>
                            <CoworkingCard coworking={cw} />
                        </div>
                    ))}
                </div>
            )}
        </Container>
    );
};

export default CoworkingPage;
