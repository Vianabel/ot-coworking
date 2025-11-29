import React, { useState } from 'react';
import {
    Card,
    CardContent,
    Typography,
    Button,
    TextField,
    CardActions,
    Box,
    Fade,
    IconButton,
    Chip,
    Alert
} from '@mui/material';
import { Edit, Delete, Save, Close, Construction } from '@mui/icons-material';
import { CoworkingFacility } from '../types/facilityType';
import ConfirmDeleteDialog from './ConfirmDeleteDialog';

interface AdminFacilityCardProps {
    facility: CoworkingFacility;
    onUpdate: (data: { facilityTypeId: number, newQuantity: number }) => Promise<void>;
    onDelete: (facilityTypeId: number) => Promise<void>;
}

const AdminFacilityCard: React.FC<AdminFacilityCardProps> = ({ facility, onUpdate, onDelete }) => {
    const [editMode, setEditMode] = useState(false);
    const [quantity, setQuantity] = useState(facility.quantity);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

    const handleSave = async () => {
        if (!facility.FacilityType?.id) return;

        if (quantity < 1) {
            setError('Количество должно быть не менее 1');
            return;
        }

        setLoading(true);
        try {
            await onUpdate({
                facilityTypeId: facility.FacilityType.id,
                newQuantity: quantity
            });
            setEditMode(false);
            setError('');
        } catch (err) {
            setError('Ошибка при обновлении');
        } finally {
            setLoading(false);
        }
    };

    const handleCancel = () => {
        setEditMode(false);
        setQuantity(facility.quantity);
        setError('');
    };

    const categoryName = facility.FacilityType?.FacilityCategory?.name || 'Без категории';
    const hasProperties = facility.FacilityType?.Properties && facility.FacilityType.Properties.length > 0;

    return (
        <Fade in={true}>
            <Card
                sx={{
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    borderRadius: 3,
                    boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
                    transition: 'all 0.3s ease',
                    overflow: 'visible',
                    '&:hover': {
                        transform: 'translateY(-8px)',
                        boxShadow: '0 12px 40px rgba(0,0,0,0.15)',
                    }
                }}
            >
                <CardContent sx={{ p: 3, flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
                    {/* Заголовок */}
                    <Box sx={{ display: 'flex', alignItems: 'flex-start', mb: 2, gap: 2 }}>
                        <Box
                            sx={{
                                backgroundColor: 'primary.main',
                                borderRadius: 2,
                                p: 1.5,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                            }}
                        >
                            <Construction sx={{ fontSize: 28, color: 'white' }} />
                        </Box>

                        <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                            <Typography
                                variant="h6"
                                fontWeight={600}
                                sx={{
                                    wordBreak: 'break-word',
                                    lineHeight: 1.3
                                }}
                            >
                                {categoryName}
                            </Typography>
                            <Chip
                                label={`ID: ${facility.id}`}
                                size="small"
                                variant="outlined"
                                sx={{ mt: 1, fontSize: '0.7rem' }}
                            />
                        </Box>
                    </Box>

                    {/* Количество */}
                    {editMode ? (
                        <TextField
                            label="Количество"
                            type="number"
                            value={quantity}
                            onChange={(e) => {
                                setQuantity(Number(e.target.value));
                                setError('');
                            }}
                            fullWidth
                            disabled={loading}
                            inputProps={{ min: 1 }}
                            sx={{
                                mt: 2,
                                '& .MuiOutlinedInput-root': {
                                    borderRadius: 2,
                                },
                            }}
                        />
                    ) : (
                        <Typography variant="body1" sx={{ mb: 2 }}>
                            <strong>Количество:</strong> {facility.quantity}
                        </Typography>
                    )}

                    {/* Свойства */}
                    {hasProperties && (
                        <Box sx={{ mt: 1 }}>
                            <Typography variant="body2" color="text.secondary" gutterBottom>
                                Свойства:
                            </Typography>
                            {facility.FacilityType!.Properties!.map(prop => (
                                <Box key={prop.id} sx={{ display: 'flex', gap: 1, mb: 0.5 }}>
                                    <Typography variant="body2">
                                        <strong>{prop.name}:</strong>
                                    </Typography>
                                    <Typography variant="body2" color="text.secondary">
                                        {prop.value}
                                    </Typography>
                                </Box>
                            ))}
                        </Box>
                    )}

                    {/* Ошибка */}
                    {error && (
                        <Fade in={!!error}>
                            <Alert severity="error" sx={{ mt: 2, borderRadius: 2 }}>
                                {error}
                            </Alert>
                        </Fade>
                    )}
                </CardContent>

                <CardActions sx={{ p: 3, pt: 0, gap: 1 }}>
                    {editMode ? (
                        <>
                            <Button
                                size="small"
                                onClick={handleSave}
                                disabled={loading}
                                variant="contained"
                                startIcon={loading ? <></> : <Save />}
                                sx={{
                                    borderRadius: 2,
                                    textTransform: 'none',
                                    fontWeight: 600
                                }}
                            >
                                {loading ? 'Сохранение...' : 'Сохранить'}
                            </Button>
                            <Button
                                size="small"
                                color="inherit"
                                onClick={handleCancel}
                                disabled={loading}
                                startIcon={<Close />}
                                sx={{
                                    borderRadius: 2,
                                    textTransform: 'none',
                                    fontWeight: 600
                                }}
                            >
                                Отмена
                            </Button>
                        </>
                    ) : (
                        <>
                            <IconButton
                                onClick={() => setEditMode(true)}
                                size="small"
                                sx={{
                                    backgroundColor: 'primary.light',
                                    color: 'white',
                                    '&:hover': {
                                        backgroundColor: 'primary.main',
                                        transform: 'scale(1.1)'
                                    },
                                    transition: 'all 0.2s ease'
                                }}
                            >
                                <Edit fontSize="small" />
                            </IconButton>

                            <IconButton
                                onClick={() => setDeleteDialogOpen(true)}
                                size="small"
                                sx={{
                                    backgroundColor: 'error.light',
                                    color: 'white',
                                    '&:hover': {
                                        backgroundColor: 'error.main',
                                        transform: 'scale(1.1)'
                                    },
                                    transition: 'all 0.2s ease'
                                }}
                            >
                                <Delete fontSize="small" />
                            </IconButton>
                        </>
                    )}
                </CardActions>

                <ConfirmDeleteDialog
                    open={deleteDialogOpen}
                    itemName="это оборудование"
                    onClose={async (confirm) => {
                        if (confirm && facility.FacilityType?.id) {
                            await onDelete(facility.FacilityType.id);
                        }
                        setDeleteDialogOpen(false);
                    }}
                />
            </Card>
        </Fade>
    );
};

export default AdminFacilityCard;