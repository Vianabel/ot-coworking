import React, { useEffect, useState } from 'react';
import {
    Container,
    TextField,
    Button,
    Typography,
    FormControlLabel,
    Checkbox,
    Paper,
    MenuItem,
    Select,
    InputLabel,
    FormControl,
    SelectChangeEvent,
} from '@mui/material';
import { useNavigate, useParams } from 'react-router-dom';
import { fetchCoworkingById, addCoworking, updateCoworking } from '../../api/coworking';
import { CreateCoworkingDto, UpdateCoworkingDto } from '../../types/coworking';
import { fetchCategories } from '../../api/category';
import {fetchFreeLocations, fetchFreeLocationsForNew} from '../../api/location';
import {Category} from "../../types/category";
import { Location as AppLocation } from '../../types/location';

const AdminCoworkingForm: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const isEdit = Boolean(id);
    const navigate = useNavigate();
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
    const [loading, setLoading] = useState(isEdit);
    const [error, setError] = useState('');

    const [categories, setCategories] = useState<Category[]>([]);
    const [locations, setLocations] = useState<AppLocation[]>([]);
    const [loadingData, setLoadingData] = useState(true);

    useEffect(() => {
        if (isEdit && id) {
            const loadCoworking = async () => {
                try {
                    const data = await fetchCoworkingById(Number(id));
                    const openingTime = data.openingTime
                        ? new Date(data.openingTime).toLocaleTimeString("en-GB", {
                            hour: "2-digit",
                            minute: "2-digit",
                            hour12: false,
                        })
                        : "";
                    const closingTime = data.closingTime
                        ? new Date(data.closingTime).toLocaleTimeString("en-GB", {
                            hour: "2-digit",
                            minute: "2-digit",
                            hour12: false,
                        })
                        : "";
                    const dateWhenOpen = data.dateWhenOpen ? data.dateWhenOpen.substring(0, 10) : '';
                    setFormData({
                        name: data.name,
                        capacity: data.capacity,
                        openingTime,
                        closingTime,
                        description: data.description,
                        dateWhenOpen,
                        status: data.status,
                        price: data.price,
                        locationId: data.locationId,
                        categoryId: data.categoryId,
                    });
                } catch (err) {
                    console.error(err);
                    setError('Ошибка загрузки коворкингов');
                } finally {
                    setLoading(false);
                }
            };
            loadCoworking();
        }
    }, [isEdit, id]);

    useEffect(() => {
        const loadInitialData = async () => {
            try {
                const locationsPromise = isEdit && id
                    ? fetchFreeLocations(Number(id))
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

                setLoadingData(false);
            } catch (err) {
                console.error(err);
                setError('Ошибка загрузки данных');
            }
        };

        loadInitialData();
    }, [isEdit, id]);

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
        try {
            if (isEdit && id) {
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
                await updateCoworking(Number(id), dto);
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
                await addCoworking(dto);
            }
            navigate('/admin/coworkings');
        } catch (err: any) {
            console.error(err);

            const serverMessage = err.response?.data?.message;
            if (Array.isArray(serverMessage)) {
                setError(serverMessage.join(', '));
            } else if (typeof serverMessage === 'string') {
                setError(serverMessage);
            } else {
                setError('Ошибка сохранения коворкинга');
            }
        }
    };

    const handleCanselUpdate = async (e: React.FormEvent)=> {
        e.preventDefault();
        navigate('/admin/coworkings');
    }

    return (
        <Container maxWidth="sm" sx={{ mt: 4 }}>
            <Paper sx={{ p: 4 }}>
                <Typography variant="h5" gutterBottom>
                    {isEdit ? 'Изменить коворкинг' : 'Добавить коворкинг'}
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
                        <TextField
                            label="Вместимость"
                            name="capacity"
                            type="number"
                            value={formData.capacity}
                            onChange={handleChange}
                            fullWidth
                            margin="normal"
                            required
                        />
                        <TextField
                            label="Цена"
                            name="price"
                            type="number"
                            inputProps={{ step: 0.01, min: 0 }}
                            value={formData.price}
                            onChange={handleChange}
                            fullWidth
                            margin="normal"
                            required
                        />
                        <TextField
                            label="Время открытия"
                            name="openingTime"
                            type="time"
                            value={formData.openingTime || "00:00"}
                            onChange={handleChange}
                            fullWidth
                            margin="normal"
                            InputLabelProps={{ shrink: true }}
                            required
                        />
                        <TextField
                            label="Время закрытия"
                            name="closingTime"
                            type="time"
                            value={formData.closingTime || "00:00"}
                            onChange={handleChange}
                            fullWidth
                            margin="normal"
                            InputLabelProps={{ shrink: true }}
                            required
                        />
                        <TextField
                            label="Описание"
                            name="description"
                            value={formData.description}
                            onChange={handleChange}
                            fullWidth
                            margin="normal"
                            multiline
                            rows={3}
                            required
                        />
                        <TextField
                            label="Дата открытия"
                            name="dateWhenOpen"
                            type="date"
                            value={formData.dateWhenOpen}
                            onChange={handleChange}
                            fullWidth
                            margin="normal"
                            InputLabelProps={{ shrink: true }}
                            required
                        />
                        <FormControlLabel
                            control={
                                <Checkbox
                                    checked={formData.status}
                                    onChange={handleChange}
                                    name="status"
                                />
                            }
                            label="Статус(открыт)"
                        />
                        <FormControl fullWidth margin="normal" required>
                            <InputLabel id="location-label">Адрес</InputLabel>
                            <Select
                                labelId="location-label"
                                name="locationId"
                                value={formData.locationId}
                                onChange={handleSelectChange}
                                label="Адрес"
                            >
                                {locations.map(location => (
                                    <MenuItem key={location.id} value={location.id}>
                                        {`${location.country}, ${location.city}, ${location.street}, ${location.addres}`}
                                    </MenuItem>
                                ))}
                            </Select>
                        </FormControl>

                        <FormControl fullWidth margin="normal" required>
                            <InputLabel id="category-label">Категория</InputLabel>
                            <Select
                                labelId="category-label"
                                name="categoryId"
                                value={formData.categoryId}
                                onChange={handleSelectChange}
                                label="Категория"
                            >
                                {categories.map(category => (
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
                        <Button type="submit" variant="contained" fullWidth sx={{ mt: 3 }}>
                            {isEdit ? 'Обновить коворкинг' : 'Добавить коворкинг'}
                        </Button>
                        <Button variant="contained" fullWidth sx={{ mt: 3 }} color="inherit" onClick={handleCanselUpdate}>
                            {isEdit ? 'Не обновлять коворкинг' : 'Не добавлять коворкинг'}
                        </Button>
                    </form>
                )}
            </Paper>
        </Container>
    );
};

export default AdminCoworkingForm;
