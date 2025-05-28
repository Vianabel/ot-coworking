import React, { useEffect, useState } from 'react';
import { Container, TextField, Button, Typography, Paper, CircularProgress } from '@mui/material';
import { useNavigate, useParams } from 'react-router-dom';
import { fetchLocationById, addLocation, updateLocation } from '../../api/location';
import { CreateLocationDto, UpdateLocationDto } from '../../types/location';
import { MapContainer, TileLayer, Marker, Popup, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const DefaultIcon = L.icon({
    iconUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png',
    iconRetinaUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon-2x.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41]
});
L.Marker.prototype.options.icon = DefaultIcon;

const AdminLocationForm: React.FC = () => {
    const { id } = useParams<{ id?: string }>();
    const isEdit = Boolean(id);
    const navigate = useNavigate();

    const [formData, setFormData] = useState<CreateLocationDto>({
        country: '',
        city: '',
        street: '',
        latitude: 53.90094,
        longitude: 27.56,
        addres: '',
    });

    const [loading, setLoading] = useState(isEdit);
    const [geocoding, setGeocoding] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (isEdit && id) {
            const loadLocation = async () => {
                try {
                    const data = await fetchLocationById(Number(id));
                    setFormData({
                        country: data.country,
                        city: data.city,
                        street: data.street,
                        latitude: data.latitude,
                        longitude: data.longitude,
                        addres: data.addres,
                    });
                } catch (err) {
                    console.error(err);
                    setError('Failed to load location details.');
                } finally {
                    setLoading(false);
                }
            };
            loadLocation();
        }
    }, [isEdit, id]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value,
        }));
    };

    const reverseGeocode = async (lat: number, lng: number) => {
        setGeocoding(true);
        try {
            const response = await fetch(
                `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`
            );
            const data = await response.json();

            if (data.address) {
                setFormData(prev => ({
                    ...prev,
                    country: data.address.country || 'Unknown Country',
                    city: data.address.city || data.address.town || data.address.village || 'Unknown City',
                    street: data.address.road || 'Unknown Street',
                    latitude: lat,
                    longitude: lng
                }));
            }
        } catch (error) {
            setError('Failed to fetch address details. Please select another location');
        } finally {
            setGeocoding(false);
        }
    };

    const handleMapClick = (lat: number, lng: number) => {
        reverseGeocode(lat, lng);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!formData.country || !formData.city || !formData.street) {
            setError('Please select a valid location on the map');
            return;
        }

        try {
            if (isEdit && id) {
                await updateLocation(Number(id), formData);
            } else {
                await addLocation(formData);
            }
            navigate('/admin/locations');
        } catch (err: any) {
            setError(err.response?.data?.message || 'Failed to save location');
        }
    };

    const handleCancel = (e: React.FormEvent) => {
        e.preventDefault();
        navigate('/admin/locations');
    };

    return (
        <Container maxWidth="md" sx={{ mt: 4 }}>
            <Paper sx={{ p: 4 }}>
                <Typography variant="h5" gutterBottom>
                    {isEdit ? 'Изменить адрес' : 'Добавить адрес'}
                </Typography>
                {loading ? (
                    <Typography>Загрузка...</Typography>
                ) : (
                    <form onSubmit={handleSubmit}>
                        <div style={{ height: '400px', marginBottom: '20px', position: 'relative' }}>
                            {geocoding && (
                                <div style={{
                                    position: 'absolute',
                                    top: 0,
                                    left: 0,
                                    right: 0,
                                    bottom: 0,
                                    backgroundColor: 'rgba(255,255,255,0.7)',
                                    display: 'flex',
                                    justifyContent: 'center',
                                    alignItems: 'center',
                                    zIndex: 1000
                                }}>
                                    <CircularProgress />
                                </div>
                            )}
                            <MapContainer
                                center={[formData.latitude, formData.longitude]}
                                zoom={13}
                                style={{ height: '100%', width: '100%' }}
                            >
                                <TileLayer
                                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                                />
                                <Marker position={[formData.latitude, formData.longitude]}>
                                    <Popup>Выбрать Локацию</Popup>
                                </Marker>
                                <LocationMarker setCoords={handleMapClick} />
                            </MapContainer>
                        </div>

                        <TextField
                            label="Страна"
                            name="country"
                            value={formData.country}
                            onChange={handleChange}
                            fullWidth
                            margin="normal"
                            required
                            InputProps={{
                                endAdornment: geocoding && <CircularProgress size={20} />
                            }}
                        />

                        <TextField
                            label="Город"
                            name="city"
                            value={formData.city}
                            onChange={handleChange}
                            fullWidth
                            margin="normal"
                            required
                            InputProps={{
                                endAdornment: geocoding && <CircularProgress size={20} />
                            }}
                        />

                        <TextField
                            label="Улица"
                            name="street"
                            value={formData.street}
                            onChange={handleChange}
                            fullWidth
                            margin="normal"
                            required
                            InputProps={{
                                endAdornment: geocoding && <CircularProgress size={20} />
                            }}
                        />

                        <TextField
                            label="Дополнительная информация"
                            name="addres"
                            value={formData.addres}
                            onChange={handleChange}
                            fullWidth
                            margin="normal"
                            multiline
                            rows={3}
                        />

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
                            disabled={geocoding}
                        >
                            {isEdit ? 'Обновить адрес' : 'Добавить адрес'}
                        </Button>
                        <Button
                            variant="contained"
                            fullWidth
                            sx={{ mt: 2 }}
                            onClick={handleCancel}
                            disabled={geocoding}
                            color="inherit"
                        >
                            {isEdit ? 'Не обновлять адрес' : 'Не добавлять адрес'}
                        </Button>
                    </form>
                )}
            </Paper>
        </Container>
    );
};

const LocationMarker = ({ setCoords }: { setCoords: (lat: number, lng: number) => void }) => {
    useMapEvents({
        click(e) {
            setCoords(e.latlng.lat, e.latlng.lng);
        }
    });
    return null;
};

export default AdminLocationForm;