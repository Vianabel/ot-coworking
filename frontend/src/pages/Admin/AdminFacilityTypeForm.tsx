import React, { useEffect, useState } from 'react';
import {
    Container,
    Button,
    Typography,
    Paper,
    MenuItem,
    Select,
    InputLabel,
    FormControl,
    SelectChangeEvent
} from '@mui/material';
import { useNavigate, useParams } from 'react-router-dom';
import { fetchFacilityTypeById, addFacilityType, updateFacilityType } from '../../api/facilityType';
import { fetchFacilityCategories } from '../../api/facilityCategory';
import { CreateFacilityTypeDto, UpdateFacilityTypeDto } from '../../types/facilityType';
import { FacilityCategory } from '../../types/facilityCategory';

const AdminFacilityTypeForm: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const isEdit = Boolean(id);
    const navigate = useNavigate();
    const [formData, setFormData] = useState<CreateFacilityTypeDto>({ facilityCategoryId: 0 });
    const [loading, setLoading] = useState(isEdit);
    const [error, setError] = useState('');
    const [categories, setCategories] = useState<FacilityCategory[]>([]);
    const [categoriesLoading, setCategoriesLoading] = useState(true);

    useEffect(() => {
        const loadCategories = async () => {
            try {
                const data = await fetchFacilityCategories();
                setCategories(data);
            } catch (err) {
                console.error('Failed to load categories', err);
                setError('Failed to load facility categories');
            } finally {
                setCategoriesLoading(false);
            }
        };

        const loadFacilityType = async () => {
            try {
                const response = await fetchFacilityTypeById(Number(id));
                // Обрабатываем случай, когда API возвращает массив
                const data = Array.isArray(response) ? response[0] : response;

                if (!data) {
                    throw new Error('Facility type not found');
                }

                setFormData({
                    facilityCategoryId: data.facilityCategoryId || 0
                });
            } catch (err) {
                console.error(err);
                setError('Failed to load facility type details.');
            } finally {
                setLoading(false);
            }
        };

        loadCategories();

        if (isEdit && id) {
            loadFacilityType();
        } else {
            setLoading(false);
        }
    }, [isEdit, id]);

    const handleCategoryChange = (e: SelectChangeEvent<number>) => {
        setFormData({
            ...formData,
            facilityCategoryId: Number(e.target.value)
        });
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

    const handleCancel = (e: React.FormEvent) => {
        e.preventDefault();
        navigate('/admin/facility-types');
    };

    return (
        <Container maxWidth="sm" sx={{ mt: 4 }}>
            <Paper sx={{ p: 4 }}>
                <Typography variant="h5" gutterBottom>
                    {isEdit ? 'Edit Facility Type' : 'Add Facility Type'}
                </Typography>
                {loading || categoriesLoading ? (
                    <Typography>Loading...</Typography>
                ) : (
                    <form onSubmit={handleSubmit}>
                        <FormControl fullWidth margin="normal" required>
                            <InputLabel id="category-label">Facility Category</InputLabel>
                            <Select
                                labelId="category-label"
                                name="facilityCategoryId"
                                value={formData.facilityCategoryId || ''}
                                onChange={handleCategoryChange}
                                label="Facility Category"
                            >
                                {categories.map((category) => (
                                    <MenuItem key={category.id} value={category.id}>
                                        {category.name}
                                    </MenuItem>
                                ))}
                            </Select>
                        </FormControl>

                        {error && (
                            <Typography color="error" sx={{ mt: 2 }}>
                                {error}
                            </Typography>
                        )}

                        <Button
                            type="submit"
                            variant="contained"
                            fullWidth
                            sx={{ mt: 3 }}
                        >
                            {isEdit ? 'Update Facility Type' : 'Add Facility Type'}
                        </Button>

                        <Button
                            variant="outlined"
                            fullWidth
                            sx={{ mt: 2 }}
                            onClick={handleCancel}
                        >
                            Cancel
                        </Button>
                    </form>
                )}
            </Paper>
        </Container>
    );
};

export default AdminFacilityTypeForm;