import React, { useEffect, useState } from 'react';
import { Container, TextField, Button, Typography, Paper } from '@mui/material';
import { useNavigate, useParams } from 'react-router-dom';
import { fetchLocationById, addLocation, updateLocation } from '../../api/location';
import { CreateLocationDto, UpdateLocationDto } from '../../types/location';

const AdminLocationForm: React.FC = () => {
    const { id } = useParams<{ id?: string }>();
    const isEdit = Boolean(id);
    const navigate = useNavigate();

    const [formData, setFormData] = useState<CreateLocationDto>({
        latitude: 0,
        longitude: 0,
        addres: '',
    });

    const [loading, setLoading] = useState(isEdit);
    const [error, setError] = useState<string>('');

    useEffect(() => {
        if (isEdit && id) {
            const loadLocation = async () => {
                try {
                    const data = await fetchLocationById(Number(id));
                    setFormData({
                        latitude: data.latitude,
                        longitude: data.longitude,
                        addres: data.addres,
                    });
                } catch (err) {
                    console.error(err);
                    setError('Failed to load location details.');
                } finally {
                    setLoading(false);
                }
            };
            loadLocation();
        }
    }, [isEdit, id]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: name === 'latitude' || name === 'longitude' ? Number(value) : value,
        }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            if (isEdit && id) {
                const dto: UpdateLocationDto = { ...formData };
                await updateLocation(Number(id), dto);
            } else {
                const dto: CreateLocationDto = { ...formData };
                await addLocation(dto);
            }
            navigate('/admin/locations');
        } catch (err) {
            console.error(err);
            setError('Failed to save location.');
        }
    };

    const handleCanselUpdate = async (e: React.FormEvent)=> {
        e.preventDefault();
        navigate('/admin/locations');
    }

    return (
        <Container maxWidth="sm" sx={{ mt: 4 }}>
            <Paper sx={{ p: 4 }}>
                <Typography variant="h5" gutterBottom>
                    {isEdit ? 'Edit Location' : 'Add Location'}
                </Typography>
                {loading ? (
                    <Typography>Loading...</Typography>
                ) : (
                    <form onSubmit={handleSubmit}>
                        <TextField
                            label="Latitude"
                            name="latitude"
                            type="number"
                            value={formData.latitude}
                            onChange={handleChange}
                            fullWidth
                            margin="normal"
                            required
                        />
                        <TextField
                            label="Longitude"
                            name="longitude"
                            type="number"
                            value={formData.longitude}
                            onChange={handleChange}
                            fullWidth
                            margin="normal"
                            required
                        />
                        <TextField
                            label="Address"
                            name="addres"
                            value={formData.addres}
                            onChange={handleChange}
                            fullWidth
                            margin="normal"
                            required
                        />
                        {error && (
                            <Typography color="error" sx={{ mt: 2 }}>
                                {error}
                            </Typography>
                        )}
                        <Button type="submit" variant="contained" fullWidth sx={{ mt: 3 }}>
                            {isEdit ? 'Update Location' : 'Add Location'}
                        </Button>
                        <Button variant="contained" fullWidth sx={{ mt: 3 }} onClick={handleCanselUpdate}>
                            {isEdit ? 'Cansel Update Location' : 'Cansel Location'}
                        </Button>
                    </form>
                )}
            </Paper>
        </Container>
    );
};

export default AdminLocationForm;
