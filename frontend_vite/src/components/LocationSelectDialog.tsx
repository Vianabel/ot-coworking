import React, { useState, useEffect } from 'react';
import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Button,
    TextField,
    List,
    ListItem,
    ListItemButton,
    ListItemText,
    Typography,
    CircularProgress,
} from '@mui/material';
import { fetchFreeLocationsForNew } from '../api/location';
import { Location } from '../types/location';

interface LocationSelectDialogProps {
    open: boolean;
    onClose: () => void;
    onConfirm: (locationId: number) => void;
}

const LocationSelectDialog: React.FC<LocationSelectDialogProps> = ({
                                                                       open,
                                                                       onClose,
                                                                       onConfirm,
                                                                   }) => {
    const [locations, setLocations] = useState<Location[]>([]);
    const [loading, setLoading] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedLocationId, setSelectedLocationId] = useState<number | null>(null);

    useEffect(() => {
        if (open) {
            loadLocations();
        }
    }, [open]);

    const loadLocations = async () => {
        setLoading(true);
        try {
            const locationsData = await fetchFreeLocationsForNew();
            setLocations(locationsData);
        } catch (error) {
            console.error('Ошибка загрузки адресов:', error);
        } finally {
            setLoading(false);
        }
    };

    const filteredLocations = locations.filter(location =>
        `${location.country} ${location.city} ${location.street} ${location.addres}`
            .toLowerCase()
            .includes(searchTerm.toLowerCase())
    );

    const handleConfirm = () => {
        if (selectedLocationId) {
            onConfirm(selectedLocationId);
            setSelectedLocationId(null);
            setSearchTerm('');
        }
    };

    const handleClose = () => {
        onClose();
        setSelectedLocationId(null);
        setSearchTerm('');
    };

    return (
        <Dialog open={open} onClose={handleClose} maxWidth="md" fullWidth>
            <DialogTitle>Выберите адрес для копирования</DialogTitle>
            <DialogContent>
                <TextField
                    label="Поиск адреса"
                    variant="outlined"
                    fullWidth
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    sx={{ mb: 2, mt: 1 }}
                    placeholder="Введите страну, город, улицу..."
                />
                {loading ? (
                    <div style={{ display: 'flex', justifyContent: 'center', padding: '20px' }}>
                        <CircularProgress />
                    </div>
                ) : filteredLocations.length === 0 ? (
                    <Typography color="textSecondary" textAlign="center" py={2}>
                        {searchTerm ? 'Адреса не найдены' : 'Нет свободных адресов'}
                    </Typography>
                ) : (
                    <List sx={{ maxHeight: 400, overflow: 'auto' }}>
                        {filteredLocations.map((location) => (
                            <ListItem
                                key={location.id}
                                disablePadding
                                sx={{
                                    border: '1px solid',
                                    borderColor: selectedLocationId === location.id ? 'primary.main' : 'grey.300',
                                    borderRadius: 1,
                                    mb: 1,
                                    '&:hover': {
                                        borderColor: 'primary.main',
                                    },
                                }}
                            >
                                <ListItemButton
                                    selected={selectedLocationId === location.id}
                                    onClick={() => setSelectedLocationId(location.id)}
                                >
                                    <ListItemText
                                        primary={
                                            <Typography variant="subtitle1" fontWeight="medium">
                                                {location.addres}
                                            </Typography>
                                        }
                                        secondary={
                                            <Typography variant="body2" color="textSecondary">
                                                {`${location.country}, ${location.city}, ${location.street}`}
                                            </Typography>
                                        }
                                    />
                                </ListItemButton>
                            </ListItem>
                        ))}
                    </List>
                )}
            </DialogContent>
            <DialogActions>
                <Button onClick={handleClose}>Отмена</Button>
                <Button
                    onClick={handleConfirm}
                    variant="contained"
                    disabled={!selectedLocationId}
                >
                    Копировать
                </Button>
            </DialogActions>
        </Dialog>
    );
};

export default LocationSelectDialog;
