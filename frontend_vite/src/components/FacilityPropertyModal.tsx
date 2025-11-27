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
    CircularProgress,
    Grid
} from '@mui/material';
import { Close, Settings, Save, Label, Description } from '@mui/icons-material';
import { addFacilityProperty, updateFacilityProperty } from '../api/facilityProperty';
import { CreateFacilityPropertyDto, UpdateFacilityPropertyDto, FacilityProperty as FacilityPropertyType } from '../types/facilityProperty';

interface FacilityPropertyModalProps {
    open: boolean;
    property: FacilityPropertyType | null;
    facilityTypeId: number;
    onClose: () => void;
    onSuccess: (message: string, propertyData?: FacilityPropertyType, isEdit?: boolean) => void;
    onError: (error: string) => void;
}

const FacilityPropertyModal: React.FC<FacilityPropertyModalProps> = ({
                                                                         open,
                                                                         property,
                                                                         facilityTypeId,
                                                                         onClose,
                                                                         onSuccess,
                                                                         onError
                                                                     }) => {
    const isEdit = Boolean(property);
    const [formData, setFormData] = useState<CreateFacilityPropertyDto>({
        name: '',
        value: '',
        facilityTypeId: facilityTypeId,
    });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        if (property) {
            setFormData({
                name: property.name,
                value: property.value,
                facilityTypeId: property.facilityTypeId,
            });
        } else {
            setFormData({
                name: '',
                value: '',
                facilityTypeId: facilityTypeId,
            });
        }
        setError("");
    }, [property, facilityTypeId, open]);

    const handleChange = (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
    ) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value,
        });
        setError("");
    };


    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!formData.name.trim()) {
            setError("Название свойства не может быть пустым");
            return;
        }

        if (!formData.value.trim()) {
            setError("Значение свойства не может быть пустым");
            return;
        }

        setLoading(true);
        try {
            if (isEdit && property) {
                const dto: UpdateFacilityPropertyDto = {
                    name: formData.name,
                    value: formData.value
                };
                const updatedProperty = await updateFacilityProperty(property.id, dto);
                onSuccess('Свойство успешно обновлено!', updatedProperty, true);
            } else {
                const dto: CreateFacilityPropertyDto = { ...formData };
                const newProperty = await addFacilityProperty(dto);
                onSuccess('Свойство успешно создано!', newProperty, false);
            }
            onClose();
        } catch (err: any) {
            console.error(err);
            const errorMessage = err.response?.data?.message ||
                (isEdit ? "Ошибка обновления свойства" : "Ошибка создания свойства");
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
            maxWidth="md"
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
                        {isEdit ? 'Редактировать свойство' : 'Новое свойство оборудования'}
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
                <form onSubmit={handleSubmit} id="facility-property-form">
                    <Grid container spacing={3}>
                        <div style={{ flex: '0 0 100%', maxWidth: '100%', marginBottom: '16px' }}>
                            <label style={{ display: 'block', fontWeight: 500, marginBottom: '8px' }}>
                                Название свойства
                            </label>
                            <div style={{ display: 'flex', alignItems: 'center' }}>
                                <Label style={{ marginRight: '8px', color: '#6c757d' }} />
                                <input
                                    type="text"
                                    name="name"
                                    value={formData.name}
                                    onChange={handleChange}
                                    required
                                    disabled={loading}
                                    placeholder="Введите название свойства..."
                                    autoFocus
                                    style={{
                                        flex: 1,
                                        borderRadius: '8px',
                                        fontSize: '1.1rem',
                                        padding: '10px 12px',
                                        border: '1px solid #ccc',
                                    }}
                                />
                            </div>
                        </div>

                        <div style={{ flex: '0 0 100%', maxWidth: '100%', marginBottom: '16px' }}>
                            <label style={{ display: 'block', fontWeight: 500, marginBottom: '8px' }}>
                                Значение свойства
                            </label>
                            <div style={{ display: 'flex', alignItems: 'flex-start' }}>
                                <Description style={{ marginRight: '8px', color: '#6c757d', marginTop: '4px' }} />
                                <textarea
                                    name="value"
                                    value={formData.value}
                                    onChange={handleChange}
                                    required
                                    disabled={loading}
                                    placeholder="Введите значение свойства..."
                                    rows={3}
                                    style={{
                                        flex: 1,
                                        borderRadius: '8px',
                                        fontSize: '1.1rem',
                                        padding: '10px 12px',
                                        border: '1px solid #ccc',
                                        resize: 'vertical',
                                    }}
                                />
                            </div>
                        </div>
                    </Grid>

                    {error && (
                        <Fade in={!!error}>
                            <Alert severity="error" sx={{ mt: 3, borderRadius: 2 }}>
                                {error}
                            </Alert>
                        </Fade>
                    )}

                    {property && (
                        <Box sx={{ mt: 3, p: 2, backgroundColor: 'grey.50', borderRadius: 2 }}>
                            <Typography variant="body2" color="text.secondary">
                                ID свойства: <strong>{property.id}</strong> |
                                Тип оборудования: <strong>#{property.facilityTypeId}</strong>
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
                    form="facility-property-form"
                    disabled={loading || !formData.name.trim() || !formData.value.trim()}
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

export default FacilityPropertyModal;