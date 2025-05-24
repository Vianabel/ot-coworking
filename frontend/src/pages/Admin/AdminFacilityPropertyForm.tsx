import React, { useEffect, useState } from 'react';
import { Container, TextField, Button, Typography, Paper } from '@mui/material';
import { useNavigate, useParams } from 'react-router-dom';
import {
    addFacilityProperty,
    updateFacilityProperty,
    fetchPropertyById,
    fetchPropertiesByFacilityType
} from '../../api/facilityProperty';
import { CreateFacilityPropertyDto, UpdateFacilityPropertyDto } from '../../types/facilityProperty';

const AdminFacilityPropertyForm: React.FC = () => {
    const { id } = useParams<{ id?: string }>();
    const { facilityTypeId } = useParams<{ facilityTypeId?: string }>();
    const isEdit = Boolean(id);
    const navigate = useNavigate();

    // Проверяем, что facilityTypeId - валидное число
    const parsedFacilityTypeId = facilityTypeId ? Number(facilityTypeId) : NaN;

    const [formData, setFormData] = useState<CreateFacilityPropertyDto>({
        name: '',
        value: '',
        facilityTypeId: isNaN(parsedFacilityTypeId) ? 0 : parsedFacilityTypeId,
    });

    const [loading, setLoading] = useState(isEdit);
    const [error, setError] = useState('');

    useEffect(() => {
        if (isEdit && id) {
            const loadProperty = async () => {
                try {
                    const property = await fetchPropertyById(Number(id));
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
    }, [isEdit, id]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            if (isEdit && id) {
                const dto: UpdateFacilityPropertyDto = {
                    name: formData.name,
                    value: formData.value
                };
                await updateFacilityProperty(Number(id), dto);
            } else {
                const dto: CreateFacilityPropertyDto = { ...formData };
                await addFacilityProperty(dto);
            }
            navigate(`/admin/facility-types/${formData.facilityTypeId}`);
        } catch (err) {
            console.error(err);
            setError('Failed to save property.');
        }
    };

    const handleBack = () => {
        navigate(`/admin/facility-types/${formData.facilityTypeId}`);
    };

    return (
        <Container maxWidth="sm" sx={{ mt: 4 }}>
            <Paper sx={{ p: 4 }}>
                <Typography variant="h5" gutterBottom>
                    {isEdit ? 'Изменить свойство оборудования' : 'Добавить свойство оборудования'}
                </Typography>
                {loading ? (
                    <Typography>Загрузка...</Typography>
                ) : error ? (
                    <Typography color="error">{error}</Typography>
                ) : (
                    <form onSubmit={handleSubmit}>
                        <TextField
                            label="Свойство"
                            name="name"
                            value={formData.name}
                            onChange={handleChange}
                            fullWidth
                            margin="normal"
                            required
                        />
                        <TextField
                            label="Значение"
                            name="value"
                            value={formData.value}
                            onChange={handleChange}
                            fullWidth
                            margin="normal"
                            required
                        />
                        <Button
                            type="submit"
                            variant="contained"
                            fullWidth
                            sx={{ mt: 3 }}
                        >
                            {isEdit ? 'Изменить свойство' : 'Добавить свойство'}
                        </Button>
                        <Button
                            variant="contained"
                            onClick={handleBack}
                            fullWidth
                            sx={{ mt: 2 }}
                            color="inherit"
                        >
                            {isEdit ? 'Не изменять свойство' : 'Не добавлять свойство'}
                        </Button>
                    </form>
                )}
            </Paper>
        </Container>
    );
};

export default AdminFacilityPropertyForm;