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
import { fetchFreeLocations } from '../../api/location';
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
                    // Приводим даты к формату, подходящему для input type="datetime-local" и type="date"
                    const openingTime = data.openingTime ? data.openingTime.substring(0, 16) : '';
                    const closingTime = data.closingTime ? data.closingTime.substring(0, 16) : '';
                    const dateWhenOpen = data.dateWhenOpen ? data.dateWhenOpen.substring(0, 10) : '';
                    setFormData({
                        name: data.name,
                        capacity: data.capacity,
                        openingTime,
                        closingTime,
                        description: data.description,
                        dateWhenOpen,
                        status: data.status,
                        locationId: data.locationId,
                        categoryId: data.categoryId,
                    });
                } catch (err) {
                    console.error(err);
                    setError('Failed to load coworking details');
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
                const [cats, locs] = await Promise.all([
                    fetchCategories(),
                    fetchFreeLocations()
                ]);
                setCategories(cats);
                setLocations(locs);
                setLoadingData(false);
            } catch (err) {
                console.error(err);
                setError('Failed to load initial data');
            }
        };
        loadInitialData();
    }, []);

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
                    openingTime: new Date(formData.openingTime).toISOString(),
                    closingTime: new Date(formData.closingTime).toISOString(),
                    dateWhenOpen: new Date(formData.dateWhenOpen).toISOString(),
                };
                await updateCoworking(Number(id), dto);
            } else {
                const dto: CreateCoworkingDto = {
                    ...formData,
                    capacity: Number(formData.capacity),
                    locationId: Number(formData.locationId),
                    categoryId: Number(formData.categoryId),
                    openingTime: new Date(formData.openingTime).toISOString(),
                    closingTime: new Date(formData.closingTime).toISOString(),
                    dateWhenOpen: new Date(formData.dateWhenOpen).toISOString(),
                };
                await addCoworking(dto);
            }
            navigate('/admin/coworkings');
        } catch (err) {
            console.error(err);
            setError('Failed to save coworking');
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
                    {isEdit ? 'Edit Coworking' : 'Add Coworking'}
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
                        <TextField
                            label="Capacity"
                            name="capacity"
                            type="number"
                            value={formData.capacity}
                            onChange={handleChange}
                            fullWidth
                            margin="normal"
                            required
                        />
                        <TextField
                            label="Opening Time"
                            name="openingTime"
                            type="datetime-local"
                            value={formData.openingTime}
                            onChange={handleChange}
                            fullWidth
                            margin="normal"
                            InputLabelProps={{ shrink: true }}
                            required
                        />
                        <TextField
                            label="Closing Time"
                            name="closingTime"
                            type="datetime-local"
                            value={formData.closingTime}
                            onChange={handleChange}
                            fullWidth
                            margin="normal"
                            InputLabelProps={{ shrink: true }}
                            required
                        />
                        <TextField
                            label="Description"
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
                            label="Date When Open"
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
                            label="Status (Open)"
                        />
                        <FormControl fullWidth margin="normal" required>
                            <InputLabel id="location-label">Location</InputLabel>
                            <Select
                                labelId="location-label"
                                name="locationId"
                                value={formData.locationId}
                                onChange={handleSelectChange}
                                label="Location"
                            >
                                {locations.map(location => (
                                    <MenuItem key={location.id} value={location.id}>
                                        {location.addres}
                                    </MenuItem>
                                ))}
                            </Select>
                        </FormControl>

                        <FormControl fullWidth margin="normal" required>
                            <InputLabel id="category-label">Category</InputLabel>
                            <Select
                                labelId="category-label"
                                name="categoryId"
                                value={formData.categoryId}
                                onChange={handleSelectChange}
                                label="Category"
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
                            {isEdit ? 'Update Coworking' : 'Add Coworking'}
                        </Button>
                        <Button variant="contained" fullWidth sx={{ mt: 3 }} onClick={handleCanselUpdate}>
                            {isEdit ? 'Cansel Update Coworking' : 'Cansel Coworking'}
                        </Button>
                    </form>
                )}
            </Paper>
        </Container>
    );
};

export default AdminCoworkingForm;
