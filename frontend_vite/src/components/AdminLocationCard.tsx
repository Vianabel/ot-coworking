import React from 'react';
import {
    Card,
    CardContent,
    Typography,
    IconButton,
    Box,
    Chip,
    Fade
} from '@mui/material';
import {
    Edit,
    Delete,
    Place
} from '@mui/icons-material';
import { Location as LocationType } from '../types/location';

interface AdminLocationCardProps {
    location: LocationType;
    onDelete: () => void;
    onEdit: () => void;
}

const AdminLocationCard: React.FC<AdminLocationCardProps> = ({
                                                                 location,
                                                                 onDelete,
                                                                 onEdit
                                                             }) => {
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
                            <Place sx={{ fontSize: 28, color: 'white' }} />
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
                                {location.country}, {location.city}
                            </Typography>
                            <Typography
                                variant="body2"
                                color="text.secondary"
                                sx={{ mt: 1 }}
                            >
                                {location.street}
                            </Typography>
                            <Chip
                                label={`ID: ${location.id}`}
                                size="small"
                                variant="outlined"
                                sx={{ mt: 1, fontSize: '0.7rem' }}
                            />
                        </Box>
                    </Box>

                    {/* Дополнительная информация */}
                    <Box sx={{ mt: 'auto', pt: 2 }}>
                        {location.addres && (
                            <Typography
                                variant="body2"
                                color="text.secondary"
                                sx={{ mb: 2 }}
                            >
                                {location.addres}
                            </Typography>
                        )}

                        <Typography
                            variant="caption"
                            color="text.secondary"
                            sx={{ display: 'block', mb: 2 }}
                        >
                            Координаты: {location.latitude.toFixed(6)}, {location.longitude.toFixed(6)}
                        </Typography>

                        {/* Кнопки действий */}
                        <Box sx={{
                            display: 'flex',
                            gap: 1,
                            justifyContent: 'flex-end'
                        }}>
                            <IconButton
                                onClick={onEdit}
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
                                onClick={onDelete}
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
                        </Box>
                    </Box>
                </CardContent>
            </Card>
        </Fade>
    );
};

export default AdminLocationCard;