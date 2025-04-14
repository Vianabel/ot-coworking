import React, { useEffect, useState } from 'react';
import { Container, TextField, Button, Typography, Paper } from '@mui/material';
import { useNavigate, useParams } from 'react-router-dom';
import { addFacilityProperty, updateFacilityProperty, fetchPropertiesByFacilityType } from '../../api/facilityProperty';
import { CreateFacilityPropertyDto, UpdateFacilityPropertyDto } from '../../types/facilityProperty';

interface RouteParams {
    facilityTypeId: string;
    id?: string;
    [key: string]: string | undefined;
}

const AdminFacilityPropertyForm: React.FC = () => {
    const { facilityTypeId, id } = useParams<RouteParams>();
    const isEdit = Boolean(id);
    const navigate = useNavigate();
    const [formData, setFormData] = useState<CreateFacilityPropertyDto>({
        name: '',
        value: '',
        facilityTypeId: Number(facilityTypeId),
    });
    const [loading, setLoading] = useState(isEdit);
    const [error, setError] = useState('');

    useEffect(() => {
        if (isEdit && id) {
            const loadProperty = async () => {
                try {
                    // Получаем все свойства для данного типа и затем ищем нужное
                    const props = await fetchPropertiesByFacilityType(Number(facilityTypeId));
                    const property = props.find(p => p.id === Number(id));
                    if (property) {
                        setFormData({
                            name: property.name,
                            value: property.value,
                            facilityTypeId: property.facilityTypeId,
                        });
                    } else {
                        setError('Property not found');
                    }
                } catch (err) {
                    console.error(err);
                    setError('Failed to load property details.');
                } finally {
                    setLoading(false);
                }
            };
            loadProperty();
        }
    }, [isEdit, id, facilityTypeId]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            if (isEdit && id) {
                const dto: UpdateFacilityPropertyDto = { name: formData.name, value: formData.value };
                await updateFacilityProperty(Number(id), dto);
            } else {
                const dto: CreateFacilityPropertyDto = { ...formData };
                await addFacilityProperty(dto);
            }
            navigate(`/admin/facility-types/${facilityTypeId}`);
        } catch (err) {
            console.error(err);
            setError('Failed to save property.');
        }
    };

    return (
        <Container maxWidth="sm" sx={{ mt: 4 }}>
            <Paper sx={{ p: 4 }}>
                <Typography variant="h5" gutterBottom>
                    {isEdit ? 'Edit Facility Property' : 'Add Facility Property'}
                </Typography>
                {loading ? (
                    <Typography>Loading...</Typography>
                ) : (
                    <form onSubmit={handleSubmit}>
                        <TextField
                            label="Name"
                            name="name"
                            value={formData.name}
                            onChange={handleChange}
                            fullWidth
                            margin="normal"
                            required
                        />
                        <TextField
                            label="Value"
                            name="value"
                            value={formData.value}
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
                            {isEdit ? 'Update Property' : 'Add Property'}
                        </Button>
                    </form>
                )}
            </Paper>
        </Container>
    );
};

export default AdminFacilityPropertyForm;
