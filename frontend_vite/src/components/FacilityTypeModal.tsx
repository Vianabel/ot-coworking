import React, { useEffect, useState } from 'react';
import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Button,
    Typography,
    Box,
    Fade,
    IconButton,
    Divider,
    Alert,
    CircularProgress,
    FormControl,
    InputLabel,
    Select,
    MenuItem
} from '@mui/material';
import { Close, Settings, Save } from '@mui/icons-material';
import { addFacilityType, updateFacilityType } from '../api/facilityType';
import { CreateFacilityTypeDto, UpdateFacilityTypeDto, FacilityType as FacilityTypeType } from '../types/facilityType';
import { FacilityCategory } from '../types/facilityCategory';

interface FacilityTypeModalProps {
    open: boolean;
    facilityType: FacilityTypeType | null;
    categories: FacilityCategory[];
    onClose: () => void;
    onSuccess: (message: string, facilityTypeData?: FacilityTypeType, isEdit?: boolean) => void;
    onError: (error: string) => void;
}

const FacilityTypeModal: React.FC<FacilityTypeModalProps> = ({
                                                                 open,
                                                                 facilityType,
                                                                 categories,
                                                                 onClose,
                                                                 onSuccess,
                                                                 onError
                                                             }) => {
    const isEdit = Boolean(facilityType);
    const [formData, setFormData] = useState<CreateFacilityTypeDto>({ facilityCategoryId: 0 });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        if (facilityType) {
            setFormData({ facilityCategoryId: facilityType.facilityCategoryId });
        } else {
            setFormData({ facilityCategoryId: categories[0]?.id || 0 });
        }
        setError("");
    }, [facilityType, categories, open]);

    const handleCategoryChange = (e: any) => {
        setFormData({
            ...formData,
            facilityCategoryId: Number(e.target.value)
        });
        setError("");
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!formData.facilityCategoryId || formData.facilityCategoryId === 0) {
            setError("Пожалуйста, выберите категорию оборудования");
            return;
        }

        setLoading(true);
        try {
            if (isEdit && facilityType) {
                const dto: UpdateFacilityTypeDto = { ...formData };
                const updatedFacilityType = await updateFacilityType(facilityType.id, dto);
                onSuccess('Тип оборудования успешно обновлен!', updatedFacilityType, true);
            } else {
                const dto: CreateFacilityTypeDto = { ...formData };
                const newFacilityType = await addFacilityType(dto);
                onSuccess('Тип оборудования успешно создан!', newFacilityType, false);
            }
            onClose();
        } catch (err: any) {
            console.error(err);
            const errorMessage = err.response?.data?.message ||
                (isEdit ? "Ошибка обновления типа оборудования" : "Ошибка создания типа оборудования");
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
                    <Settings sx={{ fontSize: 28 }} />
                    <Typography variant="h5" fontWeight={600}>
                        {isEdit ? 'Редактировать тип оборудования' : 'Новый тип оборудования'}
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
                <form onSubmit={handleSubmit} id="facility-type-form">
                    <FormControl fullWidth margin="normal" required>
                        <InputLabel id="category-label">Категория оборудования</InputLabel>
                        <Select
                            labelId="category-label"
                            name="facilityCategoryId"
                            value={formData.facilityCategoryId || ''}
                            onChange={handleCategoryChange}
                            label="Категория оборудования"
                            disabled={loading || categories.length === 0}
                            sx={{
                                borderRadius: 2,
                                '& .MuiOutlinedInput-notchedOutline': {
                                    borderColor: 'rgba(0, 0, 0, 0.23)',
                                }
                            }}
                        >
                            {categories.map((category) => (
                                <MenuItem key={category.id} value={category.id}>
                                    {category.name}
                                </MenuItem>
                            ))}
                        </Select>
                    </FormControl>

                    {categories.length === 0 && (
                        <Alert severity="warning" sx={{ mt: 2, borderRadius: 2 }}>
                            Нет доступных категорий оборудования. Сначала создайте категорию.
                        </Alert>
                    )}

                    {error && (
                        <Fade in={!!error}>
                            <Alert severity="error" sx={{ mt: 2, borderRadius: 2 }}>
                                {error}
                            </Alert>
                        </Fade>
                    )}

                    {facilityType && (
                        <Box sx={{ mt: 3, p: 2, backgroundColor: 'grey.50', borderRadius: 2 }}>
                            <Typography variant="body2" color="text.secondary">
                                ID типа: <strong>{facilityType.id}</strong>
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
                    form="facility-type-form"
                    disabled={loading || !formData.facilityCategoryId || categories.length === 0}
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

export default FacilityTypeModal;