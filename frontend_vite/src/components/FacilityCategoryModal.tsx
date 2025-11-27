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
import { Close, Build, Save } from '@mui/icons-material';
import { addFacilityCategory, updateFacilityCategory } from '../api/facilityCategory';
import { CreateFacilityCategoryDto, UpdateFacilityCategoryDto, FacilityCategory as FacilityCategoryType } from '../types/facilityCategory';

interface FacilityCategoryModalProps {
    open: boolean;
    facilityCategory: FacilityCategoryType | null;
    onClose: () => void;
    onSuccess: (message: string, facilityCategoryData?: FacilityCategoryType, isEdit?: boolean) => void;
    onError: (error: string) => void;
}

const FacilityCategoryModal: React.FC<FacilityCategoryModalProps> = ({
                                                                         open,
                                                                         facilityCategory,
                                                                         onClose,
                                                                         onSuccess,
                                                                         onError
                                                                     }) => {
    const isEdit = Boolean(facilityCategory);
    const [formData, setFormData] = useState<CreateFacilityCategoryDto>({ name: '' });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        if (facilityCategory) {
            setFormData({ name: facilityCategory.name });
        } else {
            setFormData({ name: '' });
        }
        setError("");
    }, [facilityCategory, open]);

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
            setError("Название категории оборудования не может быть пустым");
            return;
        }

        setLoading(true);
        try {
            if (isEdit && facilityCategory) {
                const dto: UpdateFacilityCategoryDto = { ...formData };
                const updatedFacilityCategory = await updateFacilityCategory(facilityCategory.id, dto);
                onSuccess('Категория оборудования успешно обновлена!', updatedFacilityCategory, true);
            } else {
                const dto: CreateFacilityCategoryDto = { ...formData };
                const newFacilityCategory = await addFacilityCategory(dto);
                onSuccess('Категория оборудования успешно создана!', newFacilityCategory, false);
            }
            onClose();
        } catch (err: any) {
            console.error(err);
            const errorMessage = err.response?.data?.message ||
                (isEdit ? "Ошибка обновления категории оборудования" : "Ошибка создания категории оборудования");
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
                    <Build sx={{ fontSize: 28 }} />
                    <Typography variant="h5" fontWeight={600}>
                        {isEdit ? 'Редактировать категорию оборудования' : 'Новая категория оборудования'}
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
                <form onSubmit={handleSubmit} id="facility-category-form">
                    <TextField
                        label="Название категории оборудования"
                        name="name"
                        value={formData.name}
                        onChange={handleChange}
                        fullWidth
                        margin="normal"
                        required
                        disabled={loading}
                        placeholder="Введите название категории оборудования..."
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

                    {facilityCategory && (
                        <Box sx={{ mt: 3, p: 2, backgroundColor: 'grey.50', borderRadius: 2 }}>
                            <Typography variant="body2" color="text.secondary">
                                ID категории: <strong>{facilityCategory.id}</strong>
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
                    form="facility-category-form"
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

export default FacilityCategoryModal;