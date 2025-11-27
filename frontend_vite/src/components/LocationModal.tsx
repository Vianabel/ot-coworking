// LocationModal.tsx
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
import { Close, Save, Place, MyLocation } from '@mui/icons-material';
import { addLocation, updateLocation } from '../api/location';
import { CreateLocationDto, UpdateLocationDto, Location as LocationType } from '../types/location';
import { MapContainer, TileLayer, Marker, Popup, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix for default markers in react-leaflet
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

interface LocationModalProps {
    open: boolean;
    location: LocationType | null;
    onClose: () => void;
    onSuccess: (message: string, locationData?: LocationType, isEdit?: boolean) => void;
    onError: (error: string) => void;
}

const LocationModal: React.FC<LocationModalProps> = ({
                                                         open,
                                                         location,
                                                         onClose,
                                                         onSuccess,
                                                         onError
                                                     }) => {
    const isEdit = Boolean(location);
    const [formData, setFormData] = useState<CreateLocationDto>({
        country: '',
        city: '',
        street: '',
        latitude: 53.900559,
        longitude: 27.560554,
        addres: '',
    });
    const [loading, setLoading] = useState(false);
    const [geocoding, setGeocoding] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        if (location) {
            setFormData({
                country: location.country,
                city: location.city,
                street: location.street,
                latitude: location.latitude,
                longitude: location.longitude,
                addres: location.addres,
            });
        } else {
            setFormData({
                country: '',
                city: '',
                street: '',
                latitude: 53.900559,
                longitude: 27.560554,
                addres: '',
            });
        }
        setError("");
    }, [location, open]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value,
        });
        setError("");
    };

    const reverseGeocode = async (lat: number, lng: number) => {
        setGeocoding(true);
        try {
            const response = await fetch(
                `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&accept-language=ru`
            );
            const data = await response.json();

            if (data.address) {
                setFormData(prev => ({
                    ...prev,
                    country: data.address.country || prev.country,
                    city: data.address.city || data.address.town || data.address.village || data.address.municipality || prev.city,
                    street: data.address.road || data.address.pedestrian || data.address.footway || prev.street,
                    latitude: lat,
                    longitude: lng,
                    addres: prev.addres || data.address.house_number ? `${data.address.house_number}` : ''
                }));
            }
        } catch (error) {
            setError('Ошибка получения адреса. Пожалуйста, выберите другое место');
        } finally {
            setGeocoding(false);
        }
    };

    const handleMapClick = (lat: number, lng: number) => {
        reverseGeocode(lat, lng);
    };

    const getCurrentLocation = () => {
        if (navigator.geolocation) {
            setGeocoding(true);
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    const { latitude, longitude } = position.coords;
                    reverseGeocode(latitude, longitude);
                },
                (error) => {
                    setError('Не удалось получить текущее местоположение');
                    setGeocoding(false);
                }
            );
        } else {
            setError('Геолокация не поддерживается вашим браузером');
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!formData.country || !formData.city || !formData.street) {
            setError("Пожалуйста, выберите валидный адрес на карте");
            return;
        }

        setLoading(true);
        try {
            if (isEdit && location) {
                const dto: UpdateLocationDto = { ...formData };
                const updatedLocation = await updateLocation(location.id, dto);
                onSuccess('Адрес успешно обновлен!', updatedLocation, true);
            } else {
                const dto: CreateLocationDto = { ...formData };
                const newLocation = await addLocation(dto);
                onSuccess('Адрес успешно создан!', newLocation, false);
            }
            onClose();
        } catch (err: any) {
            console.error(err);
            const errorMessage = err.response?.data?.message ||
                (isEdit ? "Ошибка обновления адреса" : "Ошибка создания адреса");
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

    const LocationMarker = ({ setCoords }: { setCoords: (lat: number, lng: number) => void }) => {
        useMapEvents({
            click(e) {
                setCoords(e.latlng.lat, e.latlng.lng);
            }
        });
        return null;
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
                    <Place sx={{ fontSize: 28 }} />
                    <Typography variant="h5" fontWeight={600}>
                        {isEdit ? 'Редактировать адрес' : 'Новый адрес'}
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
                <form onSubmit={handleSubmit} id="location-form">
                    {/* Карта */}
                    <Box sx={{ height: 300, mb: 3, position: 'relative', borderRadius: 2, overflow: 'hidden' }}>
                        {geocoding && (
                            <Box sx={{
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
                            </Box>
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
                                <Popup>Выбранный адрес</Popup>
                            </Marker>
                            <LocationMarker setCoords={handleMapClick} />
                        </MapContainer>

                        {/* Кнопка текущего местоположения */}
                        <Button
                            startIcon={<MyLocation />}
                            onClick={getCurrentLocation}
                            variant="contained"
                            size="small"
                            disabled={geocoding}
                            sx={{
                                position: 'absolute',
                                top: 10,
                                right: 10,
                                zIndex: 1000,
                                borderRadius: 2,
                                textTransform: 'none',
                                fontWeight: 600
                            }}
                        >
                            Мое местоположение
                        </Button>
                    </Box>

                    <Box sx={{ display: 'grid', gridTemplateColumns: { md: '1fr 1fr' }, gap: 2 }}>
                        <TextField
                            label="Страна *"
                            name="country"
                            value={formData.country}
                            onChange={handleChange}
                            fullWidth
                            margin="normal"
                            required
                            disabled={loading}
                            InputProps={{
                                endAdornment: geocoding && <CircularProgress size={20} />
                            }}
                        />

                        <TextField
                            label="Город *"
                            name="city"
                            value={formData.city}
                            onChange={handleChange}
                            fullWidth
                            margin="normal"
                            required
                            disabled={loading}
                            InputProps={{
                                endAdornment: geocoding && <CircularProgress size={20} />
                            }}
                        />
                    </Box>

                    <TextField
                        label="Улица *"
                        name="street"
                        value={formData.street}
                        onChange={handleChange}
                        fullWidth
                        margin="normal"
                        required
                        disabled={loading}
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
                        rows={2}
                        disabled={loading}
                        placeholder="Номер дома, этаж, дополнительная информация..."
                    />

                    <Box sx={{ display: 'grid', gridTemplateColumns: { md: '1fr 1fr' }, gap: 2, mt: 2 }}>
                        <TextField
                            label="Широта"
                            name="latitude"
                            value={formData.latitude}
                            onChange={handleChange}
                            fullWidth
                            margin="normal"
                            disabled
                            helperText="Автоматически определяется с карты"
                        />

                        <TextField
                            label="Долгота"
                            name="longitude"
                            value={formData.longitude}
                            onChange={handleChange}
                            fullWidth
                            margin="normal"
                            disabled
                            helperText="Автоматически определяется с карты"
                        />
                    </Box>

                    {error && (
                        <Fade in={!!error}>
                            <Alert severity="error" sx={{ mt: 2, borderRadius: 2 }}>
                                {error}
                            </Alert>
                        </Fade>
                    )}

                    {location && (
                        <Box sx={{ mt: 3, p: 2, backgroundColor: 'grey.50', borderRadius: 2 }}>
                            <Typography variant="body2" color="text.secondary">
                                ID адреса: <strong>{location.id}</strong>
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
                    form="location-form"
                    disabled={loading || !formData.country.trim() || !formData.city.trim() || !formData.street.trim()}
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

export default LocationModal;