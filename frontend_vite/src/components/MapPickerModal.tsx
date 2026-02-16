import React, { useState, useEffect } from 'react';
import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Button,
    Box,
    CircularProgress,
    IconButton,
    TextField,
    Typography,
} from '@mui/material';
import { Close, MyLocation, Search } from '@mui/icons-material';
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const DefaultIcon = L.icon({
    iconUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png',
    iconRetinaUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon-2x.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41],
});
L.Marker.prototype.options.icon = DefaultIcon;

interface MapPickerModalProps {
    open: boolean;
    initialLat?: number;
    initialLng?: number;
    onClose: () => void;
    onConfirm: (lat: number, lng: number, address: string) => void;
}

const MapController = ({
                           lat,
                           lng,
                           shouldCenter,
                           setShouldCenter
                       }: {
    lat: number;
    lng: number;
    shouldCenter: boolean;
    setShouldCenter: (value: boolean) => void;
}) => {
    const map = useMap();
    useEffect(() => {
        if (shouldCenter) {
            map.setView([lat, lng], map.getZoom());
            setShouldCenter(false);
        }
    }, [lat, lng, shouldCenter, map, setShouldCenter]);
    return null;
};

const LocationMarker = ({ onMove }: { onMove: (lat: number, lng: number) => void }) => {
    useMapEvents({
        click(e) {
            onMove(e.latlng.lat, e.latlng.lng);
        },
    });
    return null;
};

const MapPickerModal: React.FC<MapPickerModalProps> = ({
                                                           open,
                                                           initialLat = 53.9,
                                                           initialLng = 27.56,
                                                           onClose,
                                                           onConfirm,
                                                       }) => {
    const [lat, setLat] = useState(initialLat);
    const [lng, setLng] = useState(initialLng);
    const [geocoding, setGeocoding] = useState(false);
    const [addressInput, setAddressInput] = useState('');
    const [shouldCenter, setShouldCenter] = useState(false);
    const [currentAddress, setCurrentAddress] = useState<string>('');

    const reverseGeocode = async (lat: number, lng: number) => {
        setGeocoding(true);
        try {
            const response = await fetch(
                `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&accept-language=ru`
            );
            const data = await response.json();
            if (data.display_name) {
                setCurrentAddress(data.display_name);
            } else if (data.address) {
                const parts = [];
                if (data.address.country) parts.push(data.address.country);
                if (data.address.city || data.address.town || data.address.village)
                    parts.push(data.address.city || data.address.town || data.address.village);
                if (data.address.road) parts.push(data.address.road);
                if (data.address.house_number) parts.push(data.address.house_number);
                setCurrentAddress(parts.join(', ') || 'Адрес не определён');
            } else {
                setCurrentAddress('Адрес не определён');
            }
        } catch (error) {
            console.error('Reverse geocoding error', error);
            setCurrentAddress('Ошибка получения адреса');
        } finally {
            setGeocoding(false);
        }
    };

    useEffect(() => {
        if (open) {
            reverseGeocode(lat, lng);
        }
    }, [lat, lng, open]);

    const handleMapClick = (newLat: number, newLng: number) => {
        setLat(newLat);
        setLng(newLng);
    };

    const handleSearchAddress = async () => {
        if (!addressInput.trim()) return;
        setGeocoding(true);
        try {
            const response = await fetch(
                `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(addressInput)}&limit=1`
            );
            const data = await response.json();
            if (data.length > 0) {
                const { lat, lon } = data[0];
                setLat(parseFloat(lat));
                setLng(parseFloat(lon));
                setShouldCenter(true);
            }
        } catch (error) {
            console.error('Geocoding error', error);
        } finally {
            setGeocoding(false);
        }
    };

    const handleUseCurrentLocation = () => {
        if (!navigator.geolocation) return;
        setGeocoding(true);
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                setLat(pos.coords.latitude);
                setLng(pos.coords.longitude);
                setShouldCenter(true);
                setGeocoding(false);
            },
            (err) => {
                console.error(err);
                setGeocoding(false);
            }
        );
    };

    const handleConfirm = () => {
        onConfirm(lat, lng, currentAddress);
        onClose();
    };

    return (
        <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
            <DialogTitle>
                Выберите точку на карте
                <IconButton
                    aria-label="close"
                    onClick={onClose}
                    sx={{ position: 'absolute', right: 8, top: 8 }}
                >
                    <Close />
                </IconButton>
            </DialogTitle>
            <DialogContent dividers>
                <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
                    <TextField
                        label="Поиск адреса"
                        value={addressInput}
                        onChange={(e) => setAddressInput(e.target.value)}
                        fullWidth
                        size="small"
                        onKeyPress={(e) => e.key === 'Enter' && handleSearchAddress()}
                    />
                    <Button variant="contained" onClick={handleSearchAddress} disabled={geocoding}>
                        <Search />
                    </Button>
                    <Button variant="outlined" onClick={handleUseCurrentLocation} disabled={geocoding}>
                        <MyLocation />
                    </Button>
                </Box>

                <Box sx={{ height: 400, position: 'relative' }}>
                    {geocoding && (
                        <Box
                            sx={{
                                position: 'absolute',
                                top: 0,
                                left: 0,
                                right: 0,
                                bottom: 0,
                                bgcolor: 'rgba(255,255,255,0.7)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                zIndex: 1000,
                            }}
                        >
                            <CircularProgress />
                        </Box>
                    )}
                    <MapContainer
                        center={[lat, lng]}
                        zoom={13}
                        style={{ height: '100%', width: '100%' }}
                    >
                        <TileLayer
                            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                        />
                        <Marker position={[lat, lng]} />
                        <LocationMarker onMove={handleMapClick} />
                        <MapController
                            lat={lat}
                            lng={lng}
                            shouldCenter={shouldCenter}
                            setShouldCenter={setShouldCenter}
                        />
                    </MapContainer>
                </Box>
                <Box sx={{ mt: 1 }}>
                    <Typography variant="body2" color="textSecondary">
                        Выбранный адрес: {currentAddress}
                    </Typography>
                </Box>
            </DialogContent>
            <DialogActions>
                <Button onClick={onClose}>Отмена</Button>
                <Button onClick={handleConfirm} variant="contained">
                    Выбрать
                </Button>
            </DialogActions>
        </Dialog>
    );
};

export default MapPickerModal;