import { FC, useEffect, useState, useCallback } from 'react';
import {
    Dialog,
    DialogContent,
    DialogTitle,
    IconButton,
    CircularProgress,
    Box,
    Typography,
    Chip,
    Button
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { MapContainer, TileLayer, Marker, Popup, useMapEvents, LayersControl } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet.markercluster/dist/MarkerCluster.css';
import 'leaflet.markercluster/dist/MarkerCluster.Default.css';
import MarkerClusterGroup from 'react-leaflet-cluster';
import { useNavigate } from 'react-router-dom';
import { fetchLocationsForMap } from '../api/location';

// Фикс для иконок маркеров в Leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
    iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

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
    price: number;
    capacity: number;
    status: boolean;
    avgRating: number;
    ratingCount: number;
    Location: {
        id: number;
        latitude: number;
        longitude: number;
        addres: string;
        city: string;
        street: string;
    };
}

const MapModal: FC<MapModalProps> = ({ open, onClose }) => {
    const navigate = useNavigate();
    const [coworkings, setCoworkings] = useState<MapCoworking[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [currentBounds, setCurrentBounds] = useState<string>();

    // Создаем красивую иконку для маркеров
    const createCustomIcon = (coworking: MapCoworking) => {
        return L.divIcon({
            html: `
                <div style="
                    background-color: #1976d2;
                    color: white;
                    padding: 8px 12px;
                    border-radius: 20px;
                    font-weight: bold;
                    font-size: 12px;
                    border: 3px solid white;
                    box-shadow: 0 2px 10px rgba(0,0,0,0.3);
                    white-space: nowrap;
                    max-width: 150px;
                    overflow: hidden;
                    text-overflow: ellipsis;
                    display: flex;
                    align-items: center;
                    gap: 4px;
                " >
                    <span>🏢</span>
                    <span>${coworking.name}</span>
                </div>
            `,
            className: 'custom-div-icon',
            iconSize: [150, 40],
            iconAnchor: [75, 40]
        });
    };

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
                width: 40px;
                height: 40px;
                display: flex;
                align-items: center;
                justify-content: center;
                font-weight: bold;
                border: 3px solid white;
                box-shadow: 0 2px 8px rgba(0,0,0,0.3);
            ">
                ${cluster.getChildCount()}
            </div>`,
            className: 'custom-marker-cluster',
            iconSize: L.point(40, 40, true),
        });
    };

    return (
        <Dialog open={open} onClose={onClose} fullWidth maxWidth="lg" sx={{ '& .MuiDialog-paper': { height: '80vh' } }}>
            <DialogTitle>
                <Box display="flex" justifyContent="space-between" alignItems="center">
                    <Typography variant="h6">
                        Карта коворкингов
                    </Typography>
                    <IconButton onClick={onClose}>
                        <CloseIcon />
                    </IconButton>
                </Box>
            </DialogTitle>
            <DialogContent sx={{ height: '100%', position: 'relative', p: 0 }}>
                {loading && (
                    <Box sx={{
                        position: 'absolute',
                        top: 10,
                        right: 10,
                        zIndex: 1000,
                        backgroundColor: 'white',
                        padding: 1,
                        borderRadius: 1,
                        boxShadow: 2,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 1
                    }}>
                        <CircularProgress size={20} />
                        <Typography variant="body2">Загрузка...</Typography>
                    </Box>
                )}

                <MapContainer
                    center={[53.902256, 27.556285]}
                    zoom={12}
                    style={{ height: '100%', width: '100%' }}
                    scrollWheelZoom={true}
                >
                    <LayersControl position="topright">
                        {/* Основной слой OSM */}
                        <LayersControl.BaseLayer checked name="OpenStreetMap">
                            <TileLayer
                                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                            />
                        </LayersControl.BaseLayer>

                        {/* Слой спутниковых снимков */}
                        <LayersControl.BaseLayer name="Спутник">
                            <TileLayer
                                url="https://{s}.google.com/vt/lyrs=s&x={x}&y={y}&z={z}"
                                subdomains={['mt1','mt2','mt3']}
                                attribution='&copy; Google'
                            />
                        </LayersControl.BaseLayer>

                        {/* Слой транспортной схемы */}
                        <LayersControl.BaseLayer name="Транспорт">
                            <TileLayer
                                url="https://{s}.tile-cyclosm.openstreetmap.fr/cyclosm/{z}/{x}/{y}.png"
                                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                            />
                        </LayersControl.BaseLayer>
                    </LayersControl>

                    <MapEvents onBoundsChange={handleBoundsChange} />

                    <MarkerClusterGroup
                        chunkedLoading
                        iconCreateFunction={createClusterCustomIcon}
                    >
                        {coworkings.map((cw) => (
                            <Marker
                                key={cw.id}
                                position={[cw.Location.latitude, cw.Location.longitude]}
                                icon={createCustomIcon(cw)}
                                eventHandlers={{
                                    click: () => {
                                        onClose();
                                        navigate(`/coworkings/${cw.id}`);
                                    },
                                }}
                            />
                        ))}
                    </MarkerClusterGroup>

                    {/* Слой общественного транспорта (метро) */}
                    <TileLayer
                        url="https://tileserver.memomaps.de/tilegen/{z}/{x}/{y}.png"
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors | Tiles by <a href="https://memomaps.de/">memomaps.de</a>'
                        opacity={0.7}
                    />
                </MapContainer>

                {error && (
                    <Box sx={{
                        position: 'absolute',
                        top: 10,
                        left: 10,
                        zIndex: 1000,
                        backgroundColor: 'white',
                        padding: 2,
                        borderRadius: 1,
                        boxShadow: 2,
                        color: 'error.main'
                    }}>
                        <Typography variant="body2">{error}</Typography>
                    </Box>
                )}
            </DialogContent>
        </Dialog>
    );
};

export default MapModal;