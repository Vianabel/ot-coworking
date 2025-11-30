import React, { useEffect, useState } from 'react';
import {
    Card,
    CardContent,
    Typography,
    IconButton,
    Box,
    Chip,
    Fade,
    CircularProgress
} from '@mui/material';
import {
    Edit,
    Delete,
    Settings,
    ListAlt
} from '@mui/icons-material';
import { FacilityType } from '../types/facilityType';
import { fetchFacilityCategoryById } from '../api/facilityCategory';
import { FacilityCategory } from '../types/facilityCategory';

interface AdminFacilityTypeCardProps {
    facilityType: FacilityType;
    onDelete: () => void;
    onEdit: () => void;
    onManageProperties: () => void;
}

const AdminFacilityTypeCard: React.FC<AdminFacilityTypeCardProps> = ({
                                                                         facilityType,
                                                                         onDelete,
                                                                         onEdit,
                                                                         onManageProperties
                                                                     }) => {
    const [category, setCategory] = useState<FacilityCategory | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loadCategory = async () => {
            try {
                const data = await fetchFacilityCategoryById(facilityType.facilityCategoryId);
                setCategory(data);
            } catch (err) {
                console.error('Ошибка загрузки категорий оборудования', err);
            } finally {
                setLoading(false);
            }
        };

        loadCategory();
    }, [facilityType.facilityCategoryId]);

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
                                backgroundColor: 'secondary.main',
                                borderRadius: 2,
                                p: 1.5,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                            }}
                        >
                            <Settings sx={{ fontSize: 28, color: 'white' }} />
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
                                Тип #{facilityType.id}
                            </Typography>
                            <Chip
                                label={`ID: ${facilityType.id}`}
                                size="small"
                                variant="outlined"
                                sx={{ mt: 1, fontSize: '0.7rem' }}
                            />
                        </Box>
                    </Box>

                    {/* Информация о категории */}
                    <Box sx={{ mb: 2 }}>
                        {loading ? (
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                <CircularProgress size={16} />
                                <Typography variant="body2" color="text.secondary">
                                    Загрузка категории...
                                </Typography>
                            </Box>
                        ) : (
                            <Box>
                                <Typography variant="body2" color="text.secondary" gutterBottom>
                                    Категория:
                                </Typography>
                                <Chip
                                    label={category?.name || 'Неизвестная категория'}
                                    size="small"
                                    color="primary"
                                    variant="filled"
                                    sx={{ fontWeight: 500 }}
                                />
                            </Box>
                        )}
                    </Box>

                    {/* Кнопки действий */}
                    <Box sx={{
                        mt: 'auto',
                        pt: 2,
                        display: 'flex',
                        gap: 1,
                        justifyContent: 'space-between'
                    }}>
                        <IconButton
                            onClick={onManageProperties}
                            size="small"
                            sx={{
                                backgroundColor: 'info.light',
                                color: 'white',
                                width: 40,
                                height: 40,
                                borderRadius: 2, // 👈 квадратная форма
                                '&:hover': {
                                    backgroundColor: 'info.main',
                                    transform: 'scale(1.1)'
                                },
                                transition: 'all 0.2s ease',
                                flex: 1,
                                mx: 0.5
                            }}
                            title="Управление свойствами"
                        >
                            <ListAlt fontSize="small" />
                        </IconButton>

                        <IconButton
                            onClick={onEdit}
                            size="small"
                            sx={{
                                backgroundColor: 'primary.light',
                                color: 'white',
                                width: 40,
                                height: 40,
                                borderRadius: 2,
                                '&:hover': {
                                    backgroundColor: 'primary.main',
                                    transform: 'scale(1.1)'
                                },
                                transition: 'all 0.2s ease',
                                flex: 1,
                                mx: 0.5
                            }}
                            title="Редактировать"
                        >
                            <Edit fontSize="small" />
                        </IconButton>

                        <IconButton
                            onClick={onDelete}
                            size="small"
                            sx={{
                                backgroundColor: 'error.light',
                                color: 'white',
                                width: 40,
                                height: 40,
                                borderRadius: 2,
                                '&:hover': {
                                    backgroundColor: 'error.main',
                                    transform: 'scale(1.1)'
                                },
                                transition: 'all 0.2s ease',
                                flex: 1,
                                mx: 0.5
                            }}
                            title="Удалить"
                        >
                            <Delete fontSize="small" />
                        </IconButton>
                    </Box>
                </CardContent>
            </Card>
        </Fade>
    );
};

export default AdminFacilityTypeCard;