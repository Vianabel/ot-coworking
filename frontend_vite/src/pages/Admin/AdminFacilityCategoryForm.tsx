import React, { useEffect, useState } from 'react';
import { Container, TextField, Button, Typography, Paper } from '@mui/material';
import { useNavigate, useParams } from 'react-router-dom';
import { fetchFacilityCategoryById, addFacilityCategory, updateFacilityCategory } from '../../api/facilityCategory';
import { CreateFacilityCategoryDto, UpdateFacilityCategoryDto } from '../../types/facilityCategory';

const AdminFacilityCategoryForm: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const isEdit = Boolean(id);
    const navigate = useNavigate();
    const [formData, setFormData] = useState<CreateFacilityCategoryDto>({ name: '' });
    const [loading, setLoading] = useState(isEdit);
    const [error, setError] = useState('');

    useEffect(() => {
        if (isEdit && id) {
            const loadFacilityCategory = async () => {
                try {
                    const data = await fetchFacilityCategoryById(Number(id));
                    setFormData({ name: data.name });
                } catch (err) {
                    console.error(err);
                    setError('Failed to load facility category details.');
                } finally {
                    setLoading(false);
                }
            };
            loadFacilityCategory();
        }
    }, [isEdit, id]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value,
        });
    };

    const handleCanselUpdate = async (e: React.FormEvent)=> {
        e.preventDefault();
        navigate('/admin/facility-categories');
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            if (isEdit && id) {
                const dto: UpdateFacilityCategoryDto = { ...formData };
                await updateFacilityCategory(Number(id), dto);
            } else {
                const dto: CreateFacilityCategoryDto = { ...formData };
                await addFacilityCategory(dto);
            }
            navigate('/admin/facility-categories');
        } catch (err) {
            console.error(err);
            setError('Failed to save facility category.');
        }
    };

    return (
        <Container maxWidth="sm" sx={{ mt: 4 }}>
            <Paper sx={{ p: 4 }}>
                <Typography variant="h5" gutterBottom>
                    {isEdit ? 'Изменить категорию оборудования' : 'Добавить категорию оборудования'}
                </Typography>
                {loading ? (
                    <Typography>Загрузка...</Typography>
                ) : (
                    <form onSubmit={handleSubmit}>
                        <TextField
                            label="Название"
                            name="name"
                            value={formData.name}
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
                            {isEdit ? 'Изменить категорию оборудования' : 'Добавить категорию оборудования'}
                        </Button>
                        <Button variant="contained" fullWidth sx={{ mt: 3 }} color="inherit" onClick={handleCanselUpdate}>
                            {isEdit ? 'Не изменять категорию оборудования' : 'Не добавлять категорию оборудования'}
                        </Button>
                    </form>
                )}
            </Paper>
        </Container>
    );
};

export default AdminFacilityCategoryForm;
