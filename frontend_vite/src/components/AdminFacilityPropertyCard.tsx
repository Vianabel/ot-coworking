import React from 'react';
import {
    Card,
    CardContent,
    Typography,
    IconButton,
    Box,
    Chip,
    Fade,
    Divider
} from '@mui/material';
import {
    Edit,
    Delete,
    Label,
    Description
} from '@mui/icons-material';
import { FacilityProperty } from '../types/facilityProperty';

interface AdminFacilityPropertyCardProps {
    property: FacilityProperty;
    onDelete: () => void;
    onEdit: () => void;
    facilityTypeId: number;
}

const AdminFacilityPropertyCard: React.FC<AdminFacilityPropertyCardProps> = ({
                                                                                 property,
                                                                                 onDelete,
                                                                                 onEdit,
                                                                                 facilityTypeId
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
                            <Label sx={{ fontSize: 24, color: 'white' }} />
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
                                {property.name}
                            </Typography>
                            <Box sx={{ display: 'flex', gap: 1, mt: 1, flexWrap: 'wrap' }}>
                                <Chip
                                    label={`ID: ${property.id}`}
                                    size="small"
                                    variant="outlined"
                                    sx={{ fontSize: '0.7rem' }}
                                />
                                <Chip
                                    label={`Тип: #${facilityTypeId}`}
                                    size="small"
                                    variant="outlined"
                                    color="secondary"
                                    sx={{ fontSize: '0.7rem' }}
                                />
                            </Box>
                        </Box>
                    </Box>

                    <Divider sx={{ my: 2 }} />

                    {/* Значение свойства */}
                    <Box sx={{ mb: 3, flexGrow: 1 }}>
                        <Typography
                            variant="body2"
                            color="text.secondary"
                            sx={{
                                display: 'flex',
                                alignItems: 'flex-start',
                                gap: 1,
                                mb: 1
                            }}
                        >
                            <Description fontSize="small" sx={{ mt: 0.2 }} />
                            Значение:
                        </Typography>
                        <Typography
                            variant="body1"
                            sx={{
                                backgroundColor: 'grey.50',
                                p: 2,
                                borderRadius: 2,
                                border: '1px solid',
                                borderColor: 'grey.200',
                                minHeight: '60px',
                                display: 'flex',
                                alignItems: 'center'
                            }}
                        >
                            {property.value}
                        </Typography>
                    </Box>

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
                            title="Редактировать свойство"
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
                            title="Удалить свойство"
                        >
                            <Delete fontSize="small" />
                        </IconButton>
                    </Box>
                </CardContent>
            </Card>
        </Fade>
    );
};

export default AdminFacilityPropertyCard;