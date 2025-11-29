import React, { useEffect, useState } from 'react';
import {
    Container,
    Typography,
    Button,
    Box,
    Fade,
    Zoom,
    Chip,
    Alert,
    CircularProgress,
    Paper
} from '@mui/material';
import { useNavigate, useParams } from 'react-router-dom';
import AdminFacilityCard from '../../components/AdminFacilityCard';
import { fetchCoworkingFacilities, addFacilityToCoworking, updateFacilityQuantity, deleteFacilityFromCoworking } from '../../api/facilityType';
import { CoworkingFacility } from '../../types/facilityType';
import AddFacilityDialog from '../../components/AddFacilityDialog';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import AddIcon from '@mui/icons-material/Add';
import ConstructionIcon from '@mui/icons-material/Construction';

const AdminCoworkingFacilityPage: React.FC = () => {
    const { coworkingId } = useParams<{ coworkingId: string }>();
    const navigate = useNavigate();
    const [facilities, setFacilities] = useState<CoworkingFacility[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [addDialogOpen, setAddDialogOpen] = useState(false);

    const loadFacilities = async () => {
        setLoading(true);
        setError('');
        try {
            const data = await fetchCoworkingFacilities(Number(coworkingId));
            setFacilities(data);
        } catch (err) {
            console.error('Error loading facilities:', err);
            setError('Ошибка загрузки оборудования');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadFacilities();
    }, [coworkingId]);

    const handleAddFacility = async (facilityTypeId: number, quantity: number) => {
        try {
            await addFacilityToCoworking({
                coworkingId: Number(coworkingId),
                facilityTypeId,
                quantity
            });
            setSuccess('Оборудование успешно добавлено!');
            await loadFacilities();
            setTimeout(() => setSuccess(''), 3000);
        } catch (err) {
            setError('Ошибка добавления оборудования');
        }
    };

    const handleUpdateQuantity = async (data: { facilityTypeId: number, newQuantity: number }) => {
        try {
            await updateFacilityQuantity({
                coworkingId: Number(coworkingId),
                facilityTypeId: data.facilityTypeId,
                newQuantity: data.newQuantity
            });
            setSuccess('Количество обновлено!');
            await loadFacilities();
            setTimeout(() => setSuccess(''), 3000);
        } catch (err) {
            setError('Ошибка обновления количества');
        }
    };

    const handleDelete = async (facilityTypeId: number) => {
        try {
            await deleteFacilityFromCoworking(Number(coworkingId), facilityTypeId);
            setSuccess('Оборудование удалено!');
            await loadFacilities();
            setTimeout(() => setSuccess(''), 3000);
        } catch (err) {
            setError('Ошибка удаления оборудования');
        }
    };

    const handleBack = () => {
        navigate(-1);
    };

    return (
        <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
            {/* Заголовок и кнопки */}
            <Fade in={true} timeout={800}>
                <Box sx={{ mb: 4 }}>
                    <Button
                        startIcon={<ArrowBackIcon />}
                        onClick={handleBack}
                        variant="outlined"
                        sx={{
                            mb: 3,
                            borderRadius: 2,
                            textTransform: 'none',
                            fontWeight: 600
                        }}
                    >
                        Назад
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
                                <ConstructionIcon sx={{ fontSize: 40 }} />
                                Управление оборудованием
                            </Typography>
                            <Typography variant="h6" color="text.secondary" sx={{ mt: 1 }}>
                                Управляйте оборудованием вашего коворкинга
                            </Typography>
                        </Box>

                        <Zoom in={true} timeout={1000}>
                            <Button
                                variant="contained"
                                startIcon={<AddIcon />}
                                onClick={() => setAddDialogOpen(true)}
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
                                Добавить оборудование
                            </Button>
                        </Zoom>
                    </Box>

                    {/* Статистика */}
                    <Fade in={!loading} timeout={1200}>
                        <Box sx={{ display: 'flex', gap: 2, mt: 3, flexWrap: 'wrap' }}>
                            <Chip
                                label={`Всего оборудования: ${facilities.length}`}
                                variant="outlined"
                                color="primary"
                                sx={{ px: 2, py: 1, fontSize: '0.9rem' }}
                            />
                        </Box>
                    </Fade>
                </Box>
            </Fade>

            {/* Уведомления */}
            <Box sx={{ mb: 3 }}>
                {error && (
                    <Fade in={!!error}>
                        <Alert severity="error" sx={{ borderRadius: 2 }}>
                            {error}
                        </Alert>
                    </Fade>
                )}
                {success && (
                    <Fade in={!!success}>
                        <Alert severity="success" sx={{ borderRadius: 2 }}>
                            {success}
                        </Alert>
                    </Fade>
                )}
            </Box>

            {/* Сетка оборудования */}
            {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', mt: 8 }}>
                    <Zoom in={true}>
                        <Box sx={{ textAlign: 'center' }}>
                            <CircularProgress size={60} thickness={4} />
                            <Typography variant="h6" sx={{ mt: 2, color: 'text.secondary' }}>
                                Загрузка оборудования...
                            </Typography>
                        </Box>
                    </Zoom>
                </Box>
            ) : (
                <>
                    {facilities.length === 0 ? (
                        <Fade in={true}>
                            <Paper
                                sx={{
                                    p: 8,
                                    textAlign: 'center',
                                    borderRadius: 4,
                                    background: 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)'
                                }}
                            >
                                <ConstructionIcon sx={{ fontSize: 80, color: 'text.secondary', mb: 2 }} />
                                <Typography variant="h5" color="text.secondary" gutterBottom>
                                    Оборудование не найдено
                                </Typography>
                                <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
                                    Добавьте первое оборудование для вашего коворкинга
                                </Typography>
                                <Button
                                    variant="contained"
                                    startIcon={<AddIcon />}
                                    onClick={() => setAddDialogOpen(true)}
                                    size="large"
                                >
                                    Добавить оборудование
                                </Button>
                            </Paper>
                        </Fade>
                    ) : (
                        <Box
                            sx={{
                                display: 'grid',
                                gridTemplateColumns: {
                                    xs: '1fr',
                                    sm: 'repeat(2, 1fr)',
                                    lg: 'repeat(3, 1fr)'
                                },
                                gap: 3,
                                width: '100%'
                            }}
                        >
                            {facilities.map((facility, index) => (
                                <Zoom
                                    key={facility.id}
                                    in={true}
                                    style={{ transitionDelay: `${index * 100}ms` }}
                                >
                                    <Box>
                                        <AdminFacilityCard
                                            facility={facility}
                                            onUpdate={handleUpdateQuantity}
                                            onDelete={handleDelete}
                                        />
                                    </Box>
                                </Zoom>
                            ))}
                        </Box>
                    )}
                </>
            )}

            {/* Диалог добавления */}
            <AddFacilityDialog
                open={addDialogOpen}
                onClose={() => setAddDialogOpen(false)}
                onAdd={handleAddFacility}
            />
        </Container>
    );
};

export default AdminCoworkingFacilityPage;