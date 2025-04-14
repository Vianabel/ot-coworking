import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { fetchCoworkingById } from '../../api/coworking';
import { Coworking } from '../../types/coworking';
import { Container, Typography, Box, Grid, CardMedia } from '@mui/material';

const CoworkingDetailPage: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const [coworking, setCoworking] = useState<Coworking | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loadCoworking = async () => {
            setLoading(true);
            try {
                if (id) {
                    const data = await fetchCoworkingById(Number(id));
                    setCoworking(data);
                }
            } catch (error) {
                console.error('Error fetching coworking:', error);
            } finally {
                setLoading(false);
            }
        };

        loadCoworking();
    }, [id]);

    if (loading) {
        return (
            <Container maxWidth="lg" sx={{ mt: 4 }}>
                <Typography align="center">Loading coworking details...</Typography>
            </Container>
        );
    }

    if (!coworking) {
        return (
            <Container maxWidth="lg" sx={{ mt: 4 }}>
                <Typography align="center">Coworking not found.</Typography>
            </Container>
        );
    }

    return (
        <Container maxWidth="lg" sx={{ mt: 4 }}>
            <Typography variant="h4" gutterBottom align="center">
                {coworking.name}
            </Typography>
            <Box my={2}>
                {coworking.Pictures && coworking.Pictures.length > 0 && (
                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
                        gap: '16px',
                        width: '100%'
                    }}>
                        {coworking.Pictures.map((image, index) => (
                            <div key={index}>
                                <CardMedia
                                    component="img"
                                    height="200"
                                    image={typeof image === 'string' ? image : image.linkToPicture}
                                    alt={`${coworking.name} image ${index + 1}`}
                                    style={{
                                        width: '100%',
                                        objectFit: 'cover'
                                    }}
                                />
                            </div>
                        ))}
                    </div>
                )}
            </Box>
            <Typography variant="body1" gutterBottom>
                <strong>Description:</strong> {coworking.description}
            </Typography>
            <Typography variant="body1" gutterBottom>
                <strong>Capacity:</strong> {coworking.capacity}
            </Typography>
            <Typography variant="body1" gutterBottom>
                <strong>Opening Time:</strong> {new Date(coworking.openingTime).toLocaleTimeString()}
            </Typography>
            <Typography variant="body1" gutterBottom>
                <strong>Closing Time:</strong> {new Date(coworking.closingTime).toLocaleTimeString()}
            </Typography>
            <Typography variant="body1" gutterBottom>
                <strong>Date Open:</strong> {new Date(coworking.dateWhenOpen).toLocaleDateString()}
            </Typography>
            <Typography variant="body1" gutterBottom>
                <strong>Status:</strong> {coworking.status ? 'Open' : 'Closed'}
            </Typography>
            <Typography variant="body1" gutterBottom>
                <strong>Location ID:</strong> {coworking.locationId}
            </Typography>
            <Typography variant="body1" gutterBottom>
                <strong>Category ID:</strong> {coworking.categoryId}
            </Typography>
        </Container>
    );
};

export default CoworkingDetailPage;
