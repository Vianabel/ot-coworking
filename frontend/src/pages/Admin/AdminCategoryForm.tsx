import React, { useEffect, useState } from 'react';
import { Container, TextField, Button, Typography, Paper } from '@mui/material';
import { useNavigate, useParams } from 'react-router-dom';
import { fetchCategoryById, addCategory, updateCategory } from '../../api/category';
import { CreateCategoryDto, UpdateCategoryDto } from '../../types/category';

const AdminCategoryForm: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const isEdit = Boolean(id);
    const navigate = useNavigate();
    const [formData, setFormData] = useState<CreateCategoryDto>({ name: '' });
    const [loading, setLoading] = useState(isEdit);
    const [error, setError] = useState("");

    useEffect(() => {
        if (isEdit && id) {
            const loadCategory = async () => {
                try {
                    const data = await fetchCategoryById(Number(id));
                    setFormData({ name: data.name });
                } catch (err) {
                    console.error(err);
                    setError("Failed to load category details.");
                } finally {
                    setLoading(false);
                }
            };
            loadCategory();
        }
    }, [isEdit, id]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value,
        });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!formData.name.trim()) {
            setError("Category name cannot be empty");
            return;
        }

        try {
            if (isEdit && id) {
                const dto: UpdateCategoryDto = { ...formData };
                await updateCategory(Number(id), dto);
            } else {
                const dto: CreateCategoryDto = { ...formData };
                await addCategory(dto);
            }
            navigate('/admin/categories');
        } catch (err: any) { // Добавляем тип any для доступа к response
            console.error(err);
            if (err.response?.data?.message) {
                setError(err.response.data.message); // Показываем сообщение с сервера
            } else {
                setError("Failed to save category.");
            }
        }
    };

    const handleCanselUpdate = async (e: React.FormEvent)=> {
        e.preventDefault();
        navigate('/admin/categories');
    }

    return (
        <Container maxWidth="sm" sx={{ mt: 4 }}>
            <Paper sx={{ p: 4 }}>
                <Typography variant="h5" gutterBottom>
                    {isEdit ? "Edit Category" : "Add Category"}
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
                        {error && (
                            <Typography color="error" sx={{ mt: 2 }}>
                                {error}
                            </Typography>
                        )}
                        <Button type="submit" variant="contained" fullWidth sx={{ mt: 3 }}>
                            {isEdit ? "Update Category" : "Add Category"}
                        </Button>
                        <Button variant="contained" fullWidth sx={{ mt: 3 }} onClick={handleCanselUpdate}>
                            {isEdit ? "Cansel Update Category" : "Cansel Add Category"}
                        </Button>
                    </form>
                )}
            </Paper>
        </Container>
    );
};

export default AdminCategoryForm;
