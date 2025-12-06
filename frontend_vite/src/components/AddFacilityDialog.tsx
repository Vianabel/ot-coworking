import React, { useEffect, useState } from 'react';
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
    Chip,
    Fade,
    IconButton,
    Divider,
    Alert,
    CircularProgress
} from '@mui/material';
import { Close, Save, Construction } from '@mui/icons-material';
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
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [page, setPage] = useState(1);
    const [limit] = useState(12);
    const [totalPages, setTotalPages] = useState(1);
    const [hasMore, setHasMore] = useState(true);

    const selectedFacilityType = facilityTypes.find(type => type.id === selectedType);

    useEffect(() => {
        if (open) {
            setFacilityTypes([]);
            setPage(1);
            loadFacilities(1);
            setSelectedType(null);
            setQuantity(1);
            setError('');
        }
    }, [open]);

    const loadFacilities = async (pageToLoad: number) => {
        setLoading(true);
        try {
            const res = await fetchFacilityTypes(pageToLoad, limit);
            setFacilityTypes(prev => [...prev, ...res.data]);
            setTotalPages(res.totalPages);
            setHasMore(pageToLoad < res.totalPages);
        } catch {
            setError('Ошибка загрузки типов оборудования');
        } finally {
            setLoading(false);
        }
    };

    const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
        const target = e.currentTarget;
        if (hasMore && !loading && target.scrollTop + target.clientHeight >= target.scrollHeight - 50) {
            const nextPage = page + 1;
            setPage(nextPage);
            loadFacilities(nextPage);
        }
    };

    const handleAdd = async () => {
        if (!selectedType) {
            setError('Выберите тип оборудования');
            return;
        }
        if (quantity < 1) {
            setError('Количество должно быть не менее 1');
            return;
        }
        setLoading(true);
        try {
            await onAdd(selectedType, quantity);
            onClose();
        } catch {
            setError('Ошибка при добавлении оборудования');
        } finally {
            setLoading(false);
        }
    };

    const handleClose = () => {
        if (!loading) {
            onClose();
        }
    };

    return (
        <Dialog
            open={open}
            onClose={handleClose}
            maxWidth="sm"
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
            <DialogTitle sx={{ backgroundColor: 'primary.main', color: 'white', py: 3, position: 'relative' }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    <Construction sx={{ fontSize: 28 }} />
                    <Typography variant="h5" fontWeight={600}>
                        Добавить оборудование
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
                        '&:hover': { backgroundColor: 'rgba(255,255,255,0.1)' }
                    }}
                >
                    <Close />
                </IconButton>
            </DialogTitle>
            <Divider />
            <DialogContent sx={{ py: 4 }}>
                <FormControl fullWidth sx={{ mt: 1 }}>
                    <InputLabel>Тип оборудования</InputLabel>
                    <Select
                        value={selectedType ?? ''}
                        onChange={(e) => {
                            setSelectedType(Number(e.target.value));
                            setError('');
                        }}
                        label="Тип оборудования"
                        disabled={loading}
                        sx={{ borderRadius: 2 }}
                        MenuProps={{
                            PaperProps: {
                                sx: { maxHeight: 300 },
                                onScroll: handleScroll
                            }
                        }}
                    >
                        {facilityTypes.map(type => (
                            <MenuItem key={type.id} value={type.id}>
                                <Box sx={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
                                    <span>{type.FacilityCategory?.name || 'Без категории'}</span>
                                    <Chip
                                        label={type.Properties?.length ? `${type.Properties?.length} св-ва` : 'без свойств'}
                                        size="small"
                                        variant="outlined"
                                        sx={{ ml: 1 }}
                                    />
                                </Box>
                            </MenuItem>
                        ))}
                        {loading && (
                            <Box sx={{ display: 'flex', justifyContent: 'center', p: 2 }}>
                                <CircularProgress size={20} />
                            </Box>
                        )}
                    </Select>
                </FormControl>

                {selectedFacilityType?.Properties && selectedFacilityType.Properties.length > 0 && (
                    <Fade in={true}>
                        <Box sx={{ mt: 3, p: 2, backgroundColor: 'grey.50', borderRadius: 2, border: '1px solid', borderColor: 'divider' }}>
                            <Typography variant="subtitle2" fontWeight={600} gutterBottom>
                                Свойства выбранного типа:
                            </Typography>
                            {selectedFacilityType.Properties.map(prop => (
                                <Box key={prop.id} sx={{ display: 'flex', gap: 1, mb: 0.5 }}>
                                    <Typography variant="body2" color="text.secondary">{prop.name}:</Typography>
                                    <Typography variant="body2" fontWeight={500}>{prop.value}</Typography>
                                </Box>
                            ))}
                        </Box>
                    </Fade>
                )}

                <TextField
                    label="Количество"
                    type="number"
                    value={quantity}
                    onChange={(e) => {
                        setQuantity(Number(e.target.value));
                        setError('');
                    }}
                    fullWidth
                    inputProps={{ min: 1 }}
                    disabled={loading}
                    sx={{ mt: 3 }}
                />

                {error && (
                    <Fade in={!!error}>
                        <Alert severity="error" sx={{ mt: 2, borderRadius: 2 }}>
                            {error}
                        </Alert>
                    </Fade>
                )}
            </DialogContent>
            <DialogActions sx={{ px: 4, py: 3, gap: 2 }}>
                <Button onClick={handleClose} disabled={loading} variant="outlined" sx={{ borderRadius: 2, px: 4, textTransform: 'none', fontWeight: 600 }}>
                    Отмена
                </Button>
                <Button
                    onClick={handleAdd}
                    disabled={loading || !selectedType}
                    variant="contained"
                    startIcon={loading ? <CircularProgress size={20} /> : <Save />}
                    sx={{ borderRadius: 2, px: 4, textTransform: 'none', fontWeight: 600, minWidth: 140 }}
                >
                    {loading ? 'Добавление...' : 'Добавить'}
                </Button>
            </DialogActions>
        </Dialog>
    );
};

export default AddFacilityDialog;
