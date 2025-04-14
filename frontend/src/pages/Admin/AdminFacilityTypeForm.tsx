import React, { useEffect, useState } from 'react';
import { Container, TextField, Button, Typography, Paper } from '@mui/material';
import { useNavigate, useParams } from 'react-router-dom';
import { fetchFacilityTypeById, addFacilityType, updateFacilityType } from '../../api/facilityType';
import { CreateFacilityTypeDto, UpdateFacilityTypeDto } from '../../types/facilityType';

const AdminFacilityTypeForm: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const isEdit = Boolean(id);
    const navigate = useNavigate();
    const [formData, setFormData] = useState<CreateFacilityTypeDto>({ facilityCategoryId: 0 });
    const [loading, setLoading] = useState(isEdit);
    const [error, setError] = useState('');

    useEffect(() => {
        if (isEdit && id) {
            const loadFacilityType = async () => {
                try {
                    const data = await fetchFacilityTypeById(Number(id));
                    setFormData({ facilityCategoryId: data.facilityCategoryId });
                } catch (err) {
                    console.error(err);
                    setError('Failed to load facility type details.');
                } finally {
                    setLoading(false);
                }
            };
            loadFacilityType();
        }
    }, [isEdit, id]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData({ ...formData, [e.target.name]: Number(e.target.value) });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            if (isEdit && id) {
                const dto: UpdateFacilityTypeDto = { ...formData };
                await updateFacilityType(Number(id), dto);
            } else {
                const dto: CreateFacilityTypeDto = { ...formData };
                await addFacilityType(dto);
            }
            navigate('/admin/facility-types');
        } catch (err) {
            console.error(err);
            setError('Failed to save facility type.');
        }
    };

    return (
        <Container maxWidth="sm" sx={{ mt: 4 }}>
            <Paper sx={{ p: 4 }}>
                <Typography variant="h5" gutterBottom>
                    {isEdit ? 'Edit Facility Type' : 'Add Facility Type'}
                </Typography>
                {loading ? (
                    <Typography>Loading...</Typography>
                ) : (
                    <form onSubmit={handleSubmit}>
                        <TextField
                            label="Facility Category ID"
                            name="facilityCategoryId"
                            type="number"
                            value={formData.facilityCategoryId}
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
                            {isEdit ? 'Update Facility Type' : 'Add Facility Type'}
                        </Button>
                    </form>
                )}
            </Paper>
        </Container>
    );
};

export default AdminFacilityTypeForm;
