import React, { useEffect, useState } from 'react';
import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    TextField,
    Button,
    Typography,
    Box,
    Fade,
    IconButton,
    Divider,
    Alert,
    CircularProgress
} from '@mui/material';
import { Close, Category, Save } from '@mui/icons-material';
import { addCategory, updateCategory } from '../api/category';
import { CreateCategoryDto, UpdateCategoryDto, Category as CategoryType } from '../types/category';

interface CategoryModalProps {
    open: boolean;
    category: CategoryType | null;
    onClose: () => void;
    onSuccess: (message: string, categoryData?: CategoryType, isEdit?: boolean) => void;
    onError: (error: string) => void;
}

const CategoryModal: React.FC<CategoryModalProps> = ({
                                                         open,
                                                         category,
                                                         onClose,
                                                         onSuccess,
                                                         onError
                                                     }) => {
    const isEdit = Boolean(category);
    const [formData, setFormData] = useState<CreateCategoryDto>({ name: '' });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        if (category) {
            setFormData({ name: category.name });
        } else {
            setFormData({ name: '' });
        }
        setError("");
    }, [category, open]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value,
        });
        setError("");
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!formData.name.trim()) {
            setError("Название категории не может быть пустым");
            return;
        }

        setLoading(true);
        try {
            if (isEdit && category) {
                const dto: UpdateCategoryDto = { ...formData };
                const updatedCategory = await updateCategory(category.id, dto);
                onSuccess('Категория успешно обновлена!', updatedCategory, true);
            } else {
                const dto: CreateCategoryDto = { ...formData };
                const newCategory = await addCategory(dto);
                onSuccess('Категория успешно создана!', newCategory, false);
            }
            onClose();
        } catch (err: any) {
            console.error(err);
            const errorMessage = err.response?.data?.message ||
                (isEdit ? "Ошибка обновления категории" : "Ошибка создания категории");
            setError(errorMessage);
            onError(errorMessage);
        } finally {
            setLoading(false);
        }
    };

    const handleClose = () => {
        if (!loading) {
            onClose();
        }
    };

    return (
        <Dialog
            open={open}
            onClose={handleClose}
            maxWidth="sm"
            fullWidth
            TransitionComponent={Fade}
            transitionDuration={400}
            PaperProps={{
                sx: {
                    borderRadius: 3,
                    boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
                    overflow: 'hidden'
                }
            }}
        >
            <DialogTitle sx={{
                backgroundColor: 'primary.main',
                color: 'white',
                py: 3,
                position: 'relative'
            }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    <Category sx={{ fontSize: 28 }} />
                    <Typography variant="h5" fontWeight={600}>
                        {isEdit ? 'Редактировать категорию' : 'Новая категория'}
                    </Typography>
                </Box>
                <IconButton
                    aria-label="close"
                    onClick={handleClose}
                    disabled={loading}
                    sx={{
                        position: 'absolute',
                        right: 16,
                        top: 16,
                        color: 'white',
                        '&:hover': {
                            backgroundColor: 'rgba(255,255,255,0.1)'
                        }
                    }}
                >
                    <Close />
                </IconButton>
            </DialogTitle>

            <Divider />

            <DialogContent sx={{ py: 4 }}>
                <form onSubmit={handleSubmit} id="category-form">
                    <TextField
                        label="Название категории"
                        name="name"
                        value={formData.name}
                        onChange={handleChange}
                        fullWidth
                        margin="normal"
                        required
                        disabled={loading}
                        placeholder="Введите название категории..."
                        sx={{
                            '& .MuiOutlinedInput-root': {
                                borderRadius: 2,
                                fontSize: '1.1rem'
                            }
                        }}
                        autoFocus
                    />

                    {error && (
                        <Fade in={!!error}>
                            <Alert severity="error" sx={{ mt: 2, borderRadius: 2 }}>
                                {error}
                            </Alert>
                        </Fade>
                    )}

                    {category && (
                        <Box sx={{ mt: 3, p: 2, backgroundColor: 'grey.50', borderRadius: 2 }}>
                            <Typography variant="body2" color="text.secondary">
                                ID категории: <strong>{category.id}</strong>
                            </Typography>
                        </Box>
                    )}
                </form>
            </DialogContent>

            <DialogActions sx={{ px: 4, py: 3, gap: 2 }}>
                <Button
                    onClick={handleClose}
                    disabled={loading}
                    variant="outlined"
                    sx={{
                        borderRadius: 2,
                        px: 4,
                        textTransform: 'none',
                        fontWeight: 600
                    }}
                >
                    Отмена
                </Button>
                <Button
                    type="submit"
                    form="category-form"
                    disabled={loading || !formData.name.trim()}
                    variant="contained"
                    startIcon={loading ? <CircularProgress size={20} /> : <Save />}
                    sx={{
                        borderRadius: 2,
                        px: 4,
                        textTransform: 'none',
                        fontWeight: 600,
                        minWidth: 140
                    }}
                >
                    {loading ? (
                        'Сохранение...'
                    ) : isEdit ? (
                        'Сохранить'
                    ) : (
                        'Создать'
                    )}
                </Button>
            </DialogActions>
        </Dialog>
    );
};

export default CategoryModal;