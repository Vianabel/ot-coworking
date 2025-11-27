import React, { useEffect, useState } from 'react';
import {
    Container,
    Typography,
    Button,
    Paper,
    Box,
    Fade,
    Zoom,
    Chip,
    Alert,
    CircularProgress,
    Grid
} from '@mui/material';
import { useParams, useNavigate } from 'react-router-dom';
import { fetchFacilityTypeById } from '../../api/facilityType';
import { fetchPropertiesByFacilityType, deleteFacilityProperty } from '../../api/facilityProperty';
import { fetchFacilityCategoryById } from '../../api/facilityCategory';
import { FacilityType } from '../../types/facilityType';
import { FacilityProperty } from '../../types/facilityProperty';
import { FacilityCategory } from '../../types/facilityCategory';
import AdminFacilityPropertyCard from '../../components/AdminFacilityPropertyCard';
import ConfirmDeleteDialog from '../../components/ConfirmDeleteDialog';
import FacilityPropertyModal from '../../components/FacilityPropertyModal';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import AddIcon from '@mui/icons-material/Add';
import SettingsIcon from '@mui/icons-material/Settings';
import CategoryIcon from '@mui/icons-material/Category';

const AdminFacilityTypeDetailPage: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const facilityTypeId = Number(id);
    const navigate = useNavigate();
    const [facilityType, setFacilityType] = useState<FacilityType | null>(null);
    const [category, setCategory] = useState<FacilityCategory | null>(null);
    const [properties, setProperties] = useState<FacilityProperty[]>([]);
    const [loading, setLoading] = useState(true);
    const [categoryLoading, setCategoryLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [propertiesError, setPropertiesError] = useState('');

    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [propertyToDelete, setPropertyToDelete] = useState<FacilityProperty | null>(null);
    const [modalOpen, setModalOpen] = useState(false);
    const [editingProperty, setEditingProperty] = useState<FacilityProperty | null>(null);

    const loadFacilityTypeDetails = async () => {
        setLoading(true);
        setError('');
        setPropertiesError('');
        try {
            const response = await fetchFacilityTypeById(facilityTypeId);
            const ft = Array.isArray(response) ? response[0] : response;

            if (!ft) {
                throw new Error('Facility type not found');
            }

            setFacilityType(ft);

            if (ft.facilityCategoryId !== undefined) {
                setCategoryLoading(true);
                try {
                    const cat = await fetchFacilityCategoryById(ft.facilityCategoryId);
                    setCategory(cat);
                } catch (err) {
                    console.error('Failed to load category', err);
                    setError('Ошибка загрузки категории.');
                } finally {
                    setCategoryLoading(false);
                }
            }

            try {
                const props = await fetchPropertiesByFacilityType(facilityTypeId);
                // ВАЖНО: Убедитесь, что props всегда массив
                const propertiesArray = Array.isArray(props) ? props : [];
                setProperties(propertiesArray);
            } catch (err) {
                console.error('Failed to load properties', err);
                setPropertiesError('Ошибка загрузки свойств.');
                setProperties([]); // Гарантируем, что это массив
            }
        } catch (err) {
            console.error(err);
            setError(err instanceof Error ? err.message : 'Ошибка загрузки деталей типа оборудования.');
            setProperties([]); // Гарантируем, что это массив даже при ошибке
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (!isNaN(facilityTypeId)) {
            loadFacilityTypeDetails();
        } else {
            setError('Неверный ID типа оборудования');
            setLoading(false);
            setProperties([]); // Гарантируем, что это массив
        }
    }, [facilityTypeId]);


    const handleDeleteClick = (property: FacilityProperty) => {
        setPropertyToDelete(property);
        setDeleteDialogOpen(true);
    };

    const handleEditClick = (property: FacilityProperty) => {
        setEditingProperty(property);
        setModalOpen(true);
    };

    const handleAddClick = () => {
        setEditingProperty(null);
        setModalOpen(true);
    };

    const handleModalClose = () => {
        setModalOpen(false);
        setEditingProperty(null);
    };

    const handleModalSuccess = (message: string, propertyData?: FacilityProperty, isEdit?: boolean) => {
        setSuccess(message);

        if (propertyData) {
            if (isEdit) {
                // ОБНОВЛЯЕМ существующее свойство
                setProperties(prev =>
                    prev.map(prop => prop.id === propertyData.id ? propertyData : prop)
                );
            } else {
                // ДОБАВЛЯЕМ новое свойство в начало списка
                setProperties(prev => [propertyData, ...prev]);
            }
        }

        setTimeout(() => setSuccess(""), 3000);
    };

    const handleDeleteConfirm = async (confirm: boolean) => {
        setDeleteDialogOpen(false);
        if (confirm && propertyToDelete) {
            try {
                await deleteFacilityProperty(propertyToDelete.id);
                setSuccess('Свойство успешно удалено!');

                // УДАЛЯЕМ СВОЙСТВО ИЗ СОСТОЯНИЯ БЕЗ ПЕРЕЗАГРУЗКИ
                setProperties(prev => prev.filter(prop => prop.id !== propertyToDelete.id));

                setTimeout(() => setSuccess(""), 3000);
            } catch (err) {
                console.error(err);
                setError('Ошибка удаления свойства.');
            }
        }
        setPropertyToDelete(null);
    };

    const handleBack = () => {
        navigate('/admin/facility-types');
    };

    return (
        <Container maxWidth="lg" sx={{mt: 4, mb: 4}}>
            {/* Заголовок и кнопки */}
            <Fade in={true} timeout={800}>
                <Box sx={{mb: 4}}>
                    <Button
                        startIcon={<ArrowBackIcon/>}
                        onClick={handleBack}
                        variant="outlined"
                        sx={{
                            mb: 3,
                            borderRadius: 2,
                            textTransform: 'none',
                            fontWeight: 600
                        }}
                    >
                        Назад к типам оборудования
                    </Button>

                    <Box sx={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: 2
                    }}>
                        <Box>
                            <Typography
                                variant="h3"
                                fontWeight={700}
                                sx={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 2,
                                    color: 'primary.main'
                                }}
                            >
                                <SettingsIcon sx={{fontSize: 40}}/>
                                Свойства типа оборудования
                            </Typography>
                            <Typography variant="h6" color="text.secondary" sx={{mt: 1}}>
                                Управление свойствами для выбранного типа оборудования
                            </Typography>
                        </Box>

                        <Zoom in={true} timeout={1000}>
                            <Button
                                variant="contained"
                                startIcon={<AddIcon/>}
                                onClick={handleAddClick}
                                sx={{
                                    px: 4,
                                    py: 1.5,
                                    borderRadius: 3,
                                    fontSize: '1.1rem',
                                    fontWeight: 600,
                                    textTransform: 'none',
                                    boxShadow: 3,
                                    '&:hover': {
                                        boxShadow: 6,
                                        transform: 'translateY(-2px)',
                                        transition: 'all 0.3s ease'
                                    }
                                }}
                            >
                                Добавить свойство
                            </Button>
                        </Zoom>
                    </Box>
                </Box>
            </Fade>

            {/* Уведомления */}
            <Box sx={{mb: 3}}>
                {error && (
                    <Fade in={!!error}>
                        <Alert severity="error" sx={{borderRadius: 2}}>
                            {error}
                        </Alert>
                    </Fade>
                )}
                {success && (
                    <Fade in={!!success}>
                        <Alert severity="success" sx={{borderRadius: 2}}>
                            {success}
                        </Alert>
                    </Fade>
                )}
            </Box>

            {/* Информация о типе оборудования */}
            {loading ? (
                <Box sx={{display: 'flex', justifyContent: 'center', mt: 8}}>
                    <Zoom in={true}>
                        <Box sx={{textAlign: 'center'}}>
                            <CircularProgress size={60} thickness={4}/>
                            <Typography variant="h6" sx={{mt: 2, color: 'text.secondary'}}>
                                Загрузка деталей типа оборудования...
                            </Typography>
                        </Box>
                    </Zoom>
                </Box>
            ) : facilityType ? (
                <>
                    <Fade in={true} timeout={1000}>
                        <Paper
                            sx={{
                                p: 4,
                                mb: 4,
                                borderRadius: 3,
                                background: 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)'
                            }}
                        >
                            <Grid container spacing={3}>
                                <div style={{flex: '0 0 100%', maxWidth: '100%', padding: '8px'}}>
                                    <div style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '16px',
                                        marginBottom: '16px'
                                    }}>
                                        <SettingsIcon style={{color: '#1976d2'}}/>
                                        <h5 style={{fontWeight: 600, margin: 0}}>
                                            Тип оборудования #{facilityType.id}
                                        </h5>
                                    </div>

                                    <div style={{display: 'flex', gap: '8px', flexWrap: 'wrap'}}>
    <span
        style={{
            border: '1px solid #1976d2',
            color: '#1976d2',
            borderRadius: '16px',
            padding: '4px 12px',
            fontSize: '0.875rem',
        }}
    >
      ID: {facilityType.id}
    </span>
                                        {category && (
                                            <span
                                                style={{
                                                    backgroundColor: '#9c27b0',
                                                    color: '#fff',
                                                    borderRadius: '16px',
                                                    padding: '4px 12px',
                                                    fontSize: '0.875rem',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    gap: '4px',
                                                }}
                                            >
        <CategoryIcon style={{fontSize: '1rem'}}/>
        Категория: {category.name}
      </span>
                                        )}
                                    </div>
                                </div>

                                <div style={{flex: '0 0 100%', maxWidth: '100%', padding: '8px'}}>
                                    <div style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '16px',
                                        marginBottom: '16px'
                                    }}>
                                        <h6 style={{color: '#6c757d', margin: 0}}>
                                            Статистика свойств:
                                        </h6>
                                    </div>

                                    <div style={{display: 'flex', gap: '8px', flexWrap: 'wrap'}}>
    <span
        style={{
            border: '1px solid #ccc',
            borderRadius: '16px',
            padding: '4px 12px',
            fontSize: '0.875rem',
        }}
    >
      Всего свойств: {properties.length}
    </span>
                                        <span
                                            style={{
                                                border: '1px solid #0288d1',
                                                color: '#0288d1',
                                                borderRadius: '16px',
                                                padding: '4px 12px',
                                                fontSize: '0.875rem',
                                            }}
                                        >
      Уникальных: {new Set(properties.map(p => p.name)).size}
    </span>
                                    </div>
                                </div>

                            </Grid>
                        </Paper>
                    </Fade>

                    {/* Сетка свойств */}
                    <Box sx={{mb: 4}}>
                        <Typography variant="h4" fontWeight={600}
                                    sx={{mb: 3, display: 'flex', alignItems: 'center', gap: 2}}>
                            Свойства оборудования
                            <Chip
                                label={properties.length}
                                color="primary"
                                sx={{fontSize: '1rem', height: '32px'}}
                            />
                        </Typography>

                        {propertiesError && (
                            <Fade in={!!propertiesError}>
                                <Alert severity="warning" sx={{borderRadius: 2, mb: 3}}>
                                    {propertiesError}
                                </Alert>
                            </Fade>
                        )}

                        {properties.length === 0 ? (
                            <Fade in={true}>
                                <Paper
                                    sx={{
                                        p: 8,
                                        textAlign: 'center',
                                        borderRadius: 4,
                                        background: 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)'
                                    }}
                                >
                                    <SettingsIcon sx={{fontSize: 80, color: 'text.secondary', mb: 2}}/>
                                    <Typography variant="h5" color="text.secondary" gutterBottom>
                                        Свойства не найдены
                                    </Typography>
                                    <Typography variant="body1" color="text.secondary" sx={{mb: 3}}>
                                        Добавьте первое свойство для этого типа оборудования
                                    </Typography>
                                    <Button
                                        variant="contained"
                                        startIcon={<AddIcon/>}
                                        onClick={handleAddClick}
                                        size="large"
                                    >
                                        Добавить свойство
                                    </Button>
                                </Paper>
                            </Fade>
                        ) : (
                            <Grid container spacing={3}>
                                {properties.map((property, index) => (
                                    <div
                                        key={property.id}
                                        style={{
                                            flex: '0 0 100%',
                                            maxWidth: '100%',
                                        }}
                                        className="grid-item"
                                    >
                                        <div
                                            style={{
                                                transition: 'transform 0.3s ease, opacity 0.3s ease',
                                                transitionDelay: `${index * 100}ms`,
                                                transform: 'scale(1)',
                                                opacity: 1,
                                            }}
                                            className="zoom-in"
                                        >
                                            <div>
                                                <AdminFacilityPropertyCard
                                                    property={property}
                                                    facilityTypeId={facilityTypeId}
                                                    onDelete={() => handleDeleteClick(property)}
                                                    onEdit={() => handleEditClick(property)}
                                                />
                                            </div>
                                        </div>
                                    </div>

                                ))}
                            </Grid>
                        )}
                    </Box>
                </>
            ) : (
                <Fade in={true}>
                    <Paper
                        sx={{
                            p: 8,
                            textAlign: 'center',
                            borderRadius: 4,
                            background: 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)'
                        }}
                    >
                        <SettingsIcon sx={{fontSize: 80, color: 'text.secondary', mb: 2}}/>
                        <Typography variant="h5" color="text.secondary" gutterBottom>
                            Тип оборудования не найден
                        </Typography>
                        <Typography variant="body1" color="text.secondary" sx={{mb: 3}}>
                            Запрошенный тип оборудования не существует или был удален
                        </Typography>
                        <Button
                            variant="contained"
                            startIcon={<ArrowBackIcon/>}
                            onClick={handleBack}
                            size="large"
                        >
                            Вернуться к типам
                        </Button>
                    </Paper>
                </Fade>
            )}

            {/* Модальное окно для добавления/редактирования свойства */}
            <FacilityPropertyModal
                open={modalOpen}
                property={editingProperty}
                facilityTypeId={facilityTypeId}
                onClose={handleModalClose}
                onSuccess={handleModalSuccess}
                onError={setError}
            />

            {/* Диалог подтверждения удаления */}
            <ConfirmDeleteDialog
                open={deleteDialogOpen}
                itemName={propertyToDelete?.name || 'это свойство'}
                onClose={handleDeleteConfirm}
            />
        </Container>
    );
};

export default AdminFacilityTypeDetailPage;