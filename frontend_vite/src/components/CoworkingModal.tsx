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
    FormControlLabel,
    Checkbox,
    MenuItem,
    FormControl,
    InputLabel,
    Select,
    SelectChangeEvent
} from '@mui/material';
import { Close, Save, WorkspacePremium } from '@mui/icons-material';
import { addCoworking, updateCoworking, fetchCoworkingById } from '../api/coworking';
import { fetchCategories } from '../api/category';
import { fetchFreeLocations, fetchFreeLocationsForNew } from '../api/location';
import { CreateCoworkingDto, UpdateCoworkingDto, Coworking as CoworkingType } from '../types/coworking';
import { Category } from '../types/category';
import { Location as AppLocation } from '../types/location';

interface CoworkingModalProps {
    open: boolean;
    coworking: CoworkingType | null;
    onClose: () => void;
    onSuccess: (message: string, coworkingData?: CoworkingType, isEdit?: boolean) => void;
    onError: (error: string) => void;
}

const CoworkingModal: React.FC<CoworkingModalProps> = ({
                                                           open,
                                                           coworking,
                                                           onClose,
                                                           onSuccess,
                                                           onError
                                                       }) => {
    const isEdit = Boolean(coworking);
    const [formData, setFormData] = useState({
        name: '',
        capacity: 0,
        openingTime: '',
        closingTime: '',
        description: '',
        dateWhenOpen: '',
        status: false,
        price: 0,
        locationId: 0,
        categoryId: 0,
    });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const [categories, setCategories] = useState<Category[]>([]);
    const [locations, setLocations] = useState<AppLocation[]>([]);
    const [loadingData, setLoadingData] = useState(true);

    useEffect(() => {
        const loadInitialData = async () => {
            setLoadingData(true);
            try {
                const locationsPromise = isEdit && coworking
                    ? fetchFreeLocations(coworking.id)
                    : fetchFreeLocationsForNew();

                const [cats, locs] = await Promise.all([
                    fetchCategories(),
                    locationsPromise,
                ]);

                setCategories(cats);
                setLocations(locs);

                if (!isEdit) {
                    setFormData(prev => ({
                        ...prev,
                        locationId: locs.length > 0 ? locs[0].id : prev.locationId,
                        categoryId: cats.length > 0 ? cats[0].id : prev.categoryId,
                    }));
                }
            } catch (err) {
                console.error(err);
                setError('Ошибка загрузки данных');
            } finally {
                setLoadingData(false);
            }
        };

        if (open) {
            loadInitialData();
        }
    }, [open, isEdit, coworking]);

    useEffect(() => {
        if (coworking && open) {
            const openingTime = coworking.openingTime
                ? new Date(coworking.openingTime).toLocaleTimeString("en-GB", {
                    hour: "2-digit",
                    minute: "2-digit",
                    hour12: false,
                })
                : "";
            const closingTime = coworking.closingTime
                ? new Date(coworking.closingTime).toLocaleTimeString("en-GB", {
                    hour: "2-digit",
                    minute: "2-digit",
                    hour12: false,
                })
                : "";
            const dateWhenOpen = coworking.dateWhenOpen ? coworking.dateWhenOpen.substring(0, 10) : '';

            setFormData({
                name: coworking.name,
                capacity: coworking.capacity,
                openingTime,
                closingTime,
                description: coworking.description,
                dateWhenOpen,
                status: coworking.status,
                price: coworking.price,
                locationId: coworking.locationId,
                categoryId: coworking.categoryId,
            });
        } else if (open) {
            // Сброс формы для нового коворкинга
            setFormData({
                name: '',
                capacity: 0,
                openingTime: '09:00',
                closingTime: '18:00',
                description: '',
                dateWhenOpen: new Date().toISOString().split('T')[0],
                status: false,
                price: 0,
                locationId: locations.length > 0 ? locations[0].id : 0,
                categoryId: categories.length > 0 ? categories[0].id : 0,
            });
        }
        setError("");
    }, [coworking, open, locations, categories]);

    const handleChange = (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
    ) => {
        const { name, value, type } = e.target;
        const newValue = type === "checkbox" ? (e.target as HTMLInputElement).checked : value;
        setFormData((prev) => ({
            ...prev,
            [name]: newValue,
        }));
    };

    const handleSelectChange = (e: SelectChangeEvent<number>) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: Number(value)
        }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!formData.name.trim() || !formData.description.trim()) {
            setError("Название и описание не могут быть пустыми");
            return;
        }

        setLoading(true);
        try {
            if (isEdit && coworking) {
                const dto: UpdateCoworkingDto = {
                    ...formData,
                    capacity: Number(formData.capacity),
                    locationId: Number(formData.locationId),
                    categoryId: Number(formData.categoryId),
                    price: Number(formData.price),
                    openingTime: new Date(`1970-01-01T${formData.openingTime}:00`).toISOString(),
                    closingTime: new Date(`1970-01-01T${formData.closingTime}:00`).toISOString(),
                    dateWhenOpen: new Date(formData.dateWhenOpen).toISOString(),
                };
                const updatedCoworking = await updateCoworking(coworking.id, dto);
                onSuccess('Коворкинг успешно обновлен!', updatedCoworking, true);
            } else {
                const dto: CreateCoworkingDto = {
                    ...formData,
                    capacity: Number(formData.capacity),
                    locationId: Number(formData.locationId),
                    categoryId: Number(formData.categoryId),
                    price: Number(formData.price),
                    openingTime: new Date(`1970-01-01T${formData.openingTime}:00`).toISOString(),
                    closingTime: new Date(`1970-01-01T${formData.closingTime}:00`).toISOString(),
                    dateWhenOpen: new Date(formData.dateWhenOpen).toISOString(),
                };
                const newCoworking = await addCoworking(dto);
                onSuccess('Коворкинг успешно создан!', newCoworking, false);
            }
            onClose();
        } catch (err: any) {
            console.error(err);
            const serverMessage = err.response?.data?.message;
            let errorMessage = 'Ошибка сохранения коворкинга';

            if (Array.isArray(serverMessage)) {
                errorMessage = serverMessage.join(', ');
            } else if (typeof serverMessage === 'string') {
                errorMessage = serverMessage;
            }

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
                    <WorkspacePremium sx={{ fontSize: 28 }} />
                    <Typography variant="h5" fontWeight={600}>
                        {isEdit ? 'Редактировать коворкинг' : 'Новый коворкинг'}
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
                {loadingData ? (
                    <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
                        <CircularProgress />
                    </Box>
                ) : (
                    <form onSubmit={handleSubmit} id="coworking-form">
                        <Box sx={{ display: 'grid', gridTemplateColumns: { md: '1fr 1fr' }, gap: 2 }}>
                            <TextField
                                label="Название *"
                                name="name"
                                value={formData.name}
                                onChange={handleChange}
                                fullWidth
                                margin="normal"
                                required
                                disabled={loading}
                            />
                            <TextField
                                label="Вместимость *"
                                name="capacity"
                                type="number"
                                value={formData.capacity}
                                onChange={handleChange}
                                fullWidth
                                margin="normal"
                                required
                                disabled={loading}
                            />
                        </Box>

                        <Box sx={{ display: 'grid', gridTemplateColumns: { md: '1fr 1fr' }, gap: 2 }}>
                            <TextField
                                label="Цена *"
                                name="price"
                                type="number"
                                inputProps={{ step: 0.01, min: 0 }}
                                value={formData.price}
                                onChange={handleChange}
                                fullWidth
                                margin="normal"
                                required
                                disabled={loading}
                            />
                            <TextField
                                label="Дата открытия *"
                                name="dateWhenOpen"
                                type="date"
                                value={formData.dateWhenOpen}
                                onChange={handleChange}
                                fullWidth
                                margin="normal"
                                InputLabelProps={{ shrink: true }}
                                required
                                disabled={loading}
                            />
                        </Box>

                        <Box sx={{ display: 'grid', gridTemplateColumns: { md: '1fr 1fr' }, gap: 2 }}>
                            <TextField
                                label="Время открытия *"
                                name="openingTime"
                                type="time"
                                value={formData.openingTime}
                                onChange={handleChange}
                                fullWidth
                                margin="normal"
                                InputLabelProps={{ shrink: true }}
                                required
                                disabled={loading}
                            />
                            <TextField
                                label="Время закрытия *"
                                name="closingTime"
                                type="time"
                                value={formData.closingTime}
                                onChange={handleChange}
                                fullWidth
                                margin="normal"
                                InputLabelProps={{ shrink: true }}
                                required
                                disabled={loading}
                            />
                        </Box>

                        <TextField
                            label="Описание *"
                            name="description"
                            value={formData.description}
                            onChange={handleChange}
                            fullWidth
                            margin="normal"
                            multiline
                            rows={3}
                            required
                            disabled={loading}
                            placeholder="Опишите особенности вашего коворкинга..."
                        />

                        <Box sx={{ display: 'grid', gridTemplateColumns: { md: '1fr 1fr' }, gap: 2, mt: 2 }}>
                            <FormControl fullWidth margin="normal" required>
                                <InputLabel id="location-label">Адрес *</InputLabel>
                                <Select
                                    labelId="location-label"
                                    name="locationId"
                                    value={formData.locationId}
                                    onChange={handleSelectChange}
                                    label="Адрес *"
                                    disabled={loading}
                                >
                                    {locations.map(location => (
                                        <MenuItem key={location.id} value={location.id}>
                                            {`${location.country}, ${location.city}, ${location.street}`}
                                            {location.addres && `, ${location.addres}`}
                                        </MenuItem>
                                    ))}
                                </Select>
                            </FormControl>

                            <FormControl fullWidth margin="normal" required>
                                <InputLabel id="category-label">Категория *</InputLabel>
                                <Select
                                    labelId="category-label"
                                    name="categoryId"
                                    value={formData.categoryId}
                                    onChange={handleSelectChange}
                                    label="Категория *"
                                    disabled={loading}
                                >
                                    {categories.map(category => (
                                        <MenuItem key={category.id} value={category.id}>
                                            {category.name}
                                        </MenuItem>
                                    ))}
                                </Select>
                            </FormControl>
                        </Box>

                        <FormControlLabel
                            control={
                                <Checkbox
                                    checked={formData.status}
                                    onChange={handleChange}
                                    name="status"
                                    disabled={loading}
                                />
                            }
                            label="Статус (открыт)"
                            sx={{ mt: 2 }}
                        />

                        {error && (
                            <Fade in={!!error}>
                                <Alert severity="error" sx={{ mt: 2, borderRadius: 2 }}>
                                    {error}
                                </Alert>
                            </Fade>
                        )}

                        {coworking && (
                            <Box sx={{ mt: 3, p: 2, backgroundColor: 'grey.50', borderRadius: 2 }}>
                                <Typography variant="body2" color="text.secondary">
                                    ID коворкинга: <strong>{coworking.id}</strong>
                                </Typography>
                            </Box>
                        )}
                    </form>
                )}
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
                    form="coworking-form"
                    disabled={loading || loadingData || !formData.name.trim() || !formData.description.trim()}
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

export default CoworkingModal;