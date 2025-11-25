import { FC, useEffect, useState, useCallback } from 'react';
import {
    Dialog,
    DialogContent,
    DialogTitle,
    IconButton,
    CircularProgress,
    Box
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { MapContainer, TileLayer, Marker, Popup, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet.markercluster/dist/MarkerCluster.css';
import 'leaflet.markercluster/dist/MarkerCluster.Default.css';
import MarkerClusterGroup from 'react-leaflet-cluster';
import { useNavigate } from 'react-router-dom';
import { fetchLocationsForMap } from '../api/location';

const DefaultIcon = L.icon({
    iconUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png',
    iconRetinaUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon-2x.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
});

L.Marker.prototype.options.icon = DefaultIcon;

// Компонент для отслеживания перемещения карты
const MapEvents: FC<{ onBoundsChange: (bounds: string) => void }> = ({ onBoundsChange }) => {
    useMapEvents({
        moveend: (e) => {
            const map = e.target;
            const bounds = map.getBounds();
            const boundsString = [
                bounds.getSouthWest().lat,
                bounds.getSouthWest().lng,
                bounds.getNorthEast().lat,
                bounds.getNorthEast().lng
            ].join(',');
            onBoundsChange(boundsString);
        },
        zoomend: (e) => {
            const map = e.target;
            const bounds = map.getBounds();
            const boundsString = [
                bounds.getSouthWest().lat,
                bounds.getSouthWest().lng,
                bounds.getNorthEast().lat,
                bounds.getNorthEast().lng
            ].join(',');
            onBoundsChange(boundsString);
        }
    });
    return null;
};

interface MapModalProps {
    open: boolean;
    onClose: () => void;
}

// Тип для облегченных данных карты
interface MapCoworking {
    id: number;
    name: string;
    Location: {
        id: number;
        latitude: number;
        longitude: number;
        addres: string;
        city: string;
    };
}

const MapModal: FC<MapModalProps> = ({ open, onClose }) => {
    const navigate = useNavigate();
    const [coworkings, setCoworkings] = useState<MapCoworking[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [currentBounds, setCurrentBounds] = useState<string>();

    const loadCoworkings = useCallback(async (bounds?: string) => {
        try {
            setLoading(true);
            const data = await fetchLocationsForMap(bounds);
            setCoworkings(data);
            setError('');
        } catch (err) {
            setError('Ошибка загрузки коворкингов');
            console.error(err);
        } finally {
            setLoading(false);
        }
    }, []);

    // Первоначальная загрузка при открытии
    useEffect(() => {
        if (open) {
            // Сначала загружаем без bounds - все коворкинги
            loadCoworkings();
        }
    }, [open, loadCoworkings]);

    // Обработчик изменения видимой области
    const handleBoundsChange = useCallback((bounds: string) => {
        setCurrentBounds(bounds);
        // При изменении области перезагружаем данные
        loadCoworkings(bounds);
    }, [loadCoworkings]);

    const createClusterCustomIcon = (cluster: any) => {
        return L.divIcon({
            html: `<div style="
        background-color: #1976d2;
        color: white;
        border-radius: 50%;
        width: 30px;
        height: 30px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-weight: bold;
      ">
        ${cluster.getChildCount()}
      </div>`,
            className: 'custom-marker-cluster',
            iconSize: L.point(40, 40, true),
        });
    };

    return (
        <Dialog open={open} onClose={onClose} fullWidth maxWidth="lg">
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
            <DialogContent sx={{ height: '70vh', position: 'relative', p: 0 }}>
                {loading && (
                    <Box sx={{
                        position: 'absolute',
                        top: 10,
                        right: 10,
                        zIndex: 1000,
                        backgroundColor: 'white',
                        padding: 1,
                        borderRadius: 1,
                        boxShadow: 2
                    }}>
                        <CircularProgress size={20} />
                    </Box>
                )}

                <MapContainer
                    center={[53.902256, 27.556285]}
                    zoom={12}
                    style={{ height: '100%', width: '100%' }}
                >
                    <TileLayer
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                        attribution='&copy; OSM contributors'
                    />

                    <MapEvents onBoundsChange={handleBoundsChange} />

                    <MarkerClusterGroup
                        chunkedLoading
                        iconCreateFunction={createClusterCustomIcon}
                    >
                        {coworkings.map((cw) => (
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
                                    <div style={{ minWidth: 200 }}>
                                        <b>{cw.name}</b>
                                        <p style={{ margin: '5px 0', fontSize: '14px' }}>
                                            {cw.Location.addres}
                                        </p>
                                        <button
                                            onClick={() => navigate(`/coworkings/${cw.id}`)}
                                            style={{
                                                padding: '5px 10px',
                                                backgroundColor: '#1976d2',
                                                color: 'white',
                                                border: 'none',
                                                borderRadius: '4px',
                                                cursor: 'pointer'
                                            }}
                                        >
                                            Подробнее
                                        </button>
                                    </div>
                                </Popup>
                            </Marker>
                        ))}
                    </MarkerClusterGroup>
                </MapContainer>

                {error && (
                    <Box sx={{
                        position: 'absolute',
                        top: 10,
                        left: 10,
                        zIndex: 1000,
                        backgroundColor: 'white',
                        padding: 1,
                        borderRadius: 1,
                        boxShadow: 2,
                        color: 'error.main'
                    }}>
                        {error}
                    </Box>
                )}
            </DialogContent>
        </Dialog>
    );
};

export default MapModal;