import React, {useEffect, useState} from 'react';
import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Button,
    Select,
    MenuItem,
    InputLabel,
    FormControl,
    TextField,
    Typography,
    Box,
    Chip
} from '@mui/material';
import { fetchFacilityTypes } from '../api/facilityType';
import { FacilityType } from '../types/facilityType';

interface AddFacilityDialogProps {
    open: boolean;
    onClose: () => void;
    onAdd: (facilityTypeId: number, quantity: number) => Promise<void>;
}

const AddFacilityDialog: React.FC<AddFacilityDialogProps> = ({ open, onClose, onAdd }) => {
    const [facilityTypes, setFacilityTypes] = useState<FacilityType[]>([]);
    const [selectedType, setSelectedType] = useState<number | null>(null);
    const [quantity, setQuantity] = useState(1);

    // Находим выбранный тип удобства
    const selectedFacilityType = facilityTypes.find(type => type.id === selectedType);

    useEffect(() => {
        fetchFacilityTypes().then(setFacilityTypes);
    }, []);

    const handleAdd = async () => {
        if (selectedType) {
            await onAdd(selectedType, quantity);
            onClose();
        }
    };

    return (
        <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
            <DialogTitle>Добавить оборудование</DialogTitle>
            <DialogContent>
                <FormControl fullWidth sx={{ mt: 2 }}>
                    <InputLabel>Тип оборудования</InputLabel>
                    <Select
                        value={selectedType ?? ''}
                        onChange={(e) => setSelectedType(Number(e.target.value))}
                        label="Тип оборудования"
                    >
                        {facilityTypes.map(type => (
                            <MenuItem key={type.id} value={type.id}>
                                <Box sx={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
                                    <span>{type.FacilityCategory?.name}</span>
                                    <Chip
                                        label={type.Properties?.length ? `${type.Properties?.length} свойства` : 'без свойств'}
                                        size="small"
                                        sx={{ ml: 1 }}
                                    />
                                </Box>
                            </MenuItem>
                        ))}
                    </Select>
                </FormControl>

                {selectedFacilityType?.Properties && (
                    <Box sx={{ mt: 2, p: 1, border: '1px solid #eee', borderRadius: 1 }}>
                        <Typography variant="subtitle2" gutterBottom>
                            Свойства:
                        </Typography>
                        {selectedFacilityType.Properties.map(prop => (
                            <Box key={prop.id} sx={{ display: 'flex', gap: 1, mb: 0.5 }}>
                                <Typography variant="body2" color="text.secondary">
                                    {prop.name}:
                                </Typography>
                                <Typography variant="body2">
                                    {prop.value}
                                </Typography>
                            </Box>
                        ))}
                    </Box>
                )}

                <TextField
                    label="Количество"
                    type="number"
                    value={quantity}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                    fullWidth
                    sx={{ mt: 2 }}
                    inputProps={{ min: 1 }}
                />
            </DialogContent>
            <DialogActions>
                <Button onClick={onClose} variant="contained" color="inherit">Не добавлять</Button>
                <Button
                    onClick={handleAdd}
                    variant="contained"
                    disabled={!selectedType}
                >
                    Добавить
                </Button>
            </DialogActions>
        </Dialog>
    );
};

export default AddFacilityDialog;