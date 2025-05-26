import { FC, useEffect, useState } from 'react';
import {
    Dialog,
    DialogContent,
    DialogTitle,
    IconButton,
    CircularProgress,
    Box
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Coworking } from '../types/coworking';
import { useNavigate } from 'react-router-dom';
import { fetchAllCoworkings } from '../api/coworking';

const DefaultIcon = L.icon({
    iconUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png',
    iconRetinaUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon-2x.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
});

L.Marker.prototype.options.icon = DefaultIcon;

interface MapModalProps {
    open: boolean;
    onClose: () => void;
}

const MapModal: FC<MapModalProps> = ({ open, onClose }) => {
    const navigate = useNavigate();
    const [coworkings, setCoworkings] = useState<Coworking[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        const loadAllCoworkings = async () => {
            try {
                const data = await fetchAllCoworkings();
                setCoworkings(data);
                setError('');
            } catch (err) {
                setError('Ошибка загрузки коворкингов');
                console.error(err);
            } finally {
                setLoading(false);
            }
        };

        if (open) {
            loadAllCoworkings();
        }
    }, [open]);

    return (
        <Dialog open={open} onClose={onClose} fullWidth maxWidth="md">
            <DialogTitle>
                Карта коворкингов
                <IconButton
                    aria-label="close"
                    onClick={onClose}
                    sx={{ position: 'absolute', right: 8, top: 8 }}
                >
                    <CloseIcon />
                </IconButton>
            </DialogTitle>
            <DialogContent sx={{ height: '60vh', position: 'relative' }}>
                {loading ? (
                    <Box sx={{
                        display: 'flex',
                        justifyContent: 'center',
                        alignItems: 'center',
                        height: '100%'
                    }}>
                        <CircularProgress />
                    </Box>
                ) : error ? (
                    <Box sx={{
                        display: 'flex',
                        justifyContent: 'center',
                        alignItems: 'center',
                        height: '100%',
                        color: 'error.main'
                    }}>
                        {error}
                    </Box>
                ) : (
                    <MapContainer
                        center={[53.902256, 27.556285]}
                        zoom={12}
                        style={{ height: '100%', width: '100%' }}
                    >
                        <TileLayer
                            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                            attribution='&copy; OSM contributors'
                        />
                        {coworkings.map((cw) => (
                            cw.Location  && (
                                <Marker
                                    key={cw.id}
                                    position={[
                                        cw.Location.latitude,
                                        cw.Location.longitude
                                    ]}
                                    eventHandlers={{
                                        click: () => navigate(`/coworkings/${cw.id}`)
                                    }}
                                >
                                    <Popup>
                                        <b>{cw.name}</b>
                                        <p>{cw.Location.addres}</p>
                                    </Popup>
                                </Marker>
                            )
                        ))}
                    </MapContainer>
                )}
            </DialogContent>
        </Dialog>
    );
};

export default MapModal;