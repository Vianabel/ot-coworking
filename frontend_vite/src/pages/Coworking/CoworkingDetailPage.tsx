import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { fetchCoworkingById } from '../../api/coworking';
import { Coworking } from '../../types/coworking';
import {
    Container,
    Typography,
    Box,
    Chip,
    Stack,
    styled,
    Button,
    TextField,
    Rating,
    Alert,
    IconButton,
    Dialog,
    DialogTitle,
    DialogContent,
    Fade,
    Zoom,
    CircularProgress,
    Paper,
    ToggleButton,
    ToggleButtonGroup,
} from '@mui/material';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Navigation, Pagination, Autoplay } from 'swiper/modules';
import 'swiper/css';
import 'swiper/css/navigation';
import 'swiper/css/pagination';
import { fetchCategoryById } from '../../api/category';
import { fetchLocationById } from '../../api/location';
import { Category } from '../../types/category';
import { Location as AppLocation } from '../../types/location';
import { useNavigate } from "react-router-dom";
import BookingForm from "../../components/BookingForm";
import MultiDayBookingForm from "../../components/MultiDayBookingForm";
import { ShareButtons } from '../../components/ShareButtons';
import 'leaflet-routing-machine/dist/leaflet-routing-machine.css';
import 'leaflet-routing-machine';

import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import BusinessCenterIcon from '@mui/icons-material/BusinessCenter';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import PeopleIcon from '@mui/icons-material/People';
import StarIcon from '@mui/icons-material/Star';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';

import {
    fetchFeedbacks,
    deleteFeedback,
    createFeedbackWithMedia, updateFeedbackWithMedia, canLeaveFeedback as checkCanLeaveFeedbackApi
} from '../../api/feedback';
import { Feedback, FeedbackPagination } from '../../types/feedback';
import { useAuth } from '../../auth/AuthContext';
import MuiPagination from '@mui/material/Pagination';
import {CompareButton} from "../../components/CompareButton";
import {CompareToggleBtn} from "../../components/CompareToggleBtn";
import ConfirmDeleteDialog from "../../components/ConfirmDeleteDialog";
import { FeedbackReactions } from "../../components/FeedbackReactions";
import {LayersControl, MapContainer, Marker, Popup, TileLayer, useMap} from "react-leaflet";
import CloseIcon from "@mui/icons-material/Close";
import L from "leaflet";
import {FeedbackMediaUploader} from "../../components/FeedbackMediaUploader";
import {FeedbackMediaViewer} from "../../components/FeedbackMediaViewer";

import OpenInFullIcon from '@mui/icons-material/OpenInFull';
import CloseFullscreenIcon from '@mui/icons-material/CloseFullscreen';

interface RoutingProps {
    from: { lat: number; lng: number };
    to: { lat: number; lng: number };
}

const Routing: React.FC<RoutingProps> = ({ from, to }) => {
    const map = useMap();

    useEffect(() => {
        if (!from || !to) return;

        const routingControl = L.Routing.control({
            waypoints: [
                L.latLng(from.lat, from.lng),
                L.latLng(to.lat, to.lng)
            ],
            router: L.Routing.osrmv1({
                serviceUrl: 'https://router.project-osrm.org/route/v1',
                profile: 'foot',
                language: 'ru'
            }),
            lineOptions: {
                styles: [{ color: '#1976d2', weight: 6 }],
                extendToWaypoints: false,
                missingRouteTolerance: 0
            },
            show: true,
            addWaypoints: false,
            routeWhileDragging: false,
            fitSelectedRoutes: true,
            showAlternatives: false
        }).addTo(map);

        return () => {
            map.removeControl(routingControl);
        };
    }, [from, to, map]);

    return null;
};

const DetailItem = styled(Paper)(({ theme }) => ({
    display: 'flex',
    gap: theme.spacing(2),
    alignItems: 'center',
    padding: theme.spacing(2),
    borderRadius: Number(theme.shape.borderRadius) * 2,
    boxShadow: '0 2px 12px rgba(0,0,0,0.08)',
    transition: 'all 0.3s ease',
    '&:hover': {
        boxShadow: '0 4px 20px rgba(0,0,0,0.12)',
        transform: 'translateY(-2px)'
    }
}));

const FeedbacksContainer = styled(Paper)(({ theme }) => ({
    marginTop: theme.spacing(6),
    padding: theme.spacing(4),
    borderRadius: Number(theme.shape.borderRadius) * 2,
    boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
    background: 'linear-gradient(135deg, #f8f9fa 0%, #ffffff 100%)'
}));

const FeedbackCard = styled(Paper)(({ theme }) => ({
    padding: theme.spacing(3),
    marginBottom: theme.spacing(2),
    borderRadius: Number(theme.shape.borderRadius) * 2,
    boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
    border: `1px solid ${theme.palette.divider}`,
    transition: 'all 0.3s ease',
    '&:hover': {
        boxShadow: '0 4px 16px rgba(0,0,0,0.1)',
    }
}));

const CoworkingDetailPage: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const { isAuthenticated, roleId  } = useAuth();
    const [feedbacks, setFeedbacks] = useState<FeedbackPagination>({
        data: [], total: 0, page: 1, totalPages: 1
    });
    const [feedbackText, setFeedbackText] = useState('');
    const [rating, setRating] = useState<number | null>(null);
    const [isEditing, setIsEditing] = useState(false);
    const [editingFeedbackId, setEditingFeedbackId] = useState<number | null>(null);
    const [error, setError] = useState('');

    const [coworking, setCoworking] = useState<Coworking | null>(null);
    const [loading, setLoading] = useState(true);
    const [category, setCategory] = useState<Category | null>(null);
    const [location, setLocation] = useState<AppLocation | null>(null);
    const [deleteDialog, setDeleteDialog] = useState<{
        open: boolean;
        feedbackId: number | null;
        itemName: string;
    }>({
        open: false,
        feedbackId: null,
        itemName: ''
    });
    const [mapModalOpen, setMapModalOpen] = useState(false);
    const navigate = useNavigate();
    const [photos, setPhotos] = useState<File[]>([]);
    const [video, setVideo] = useState<File | null>(null);
    const [deletedMediaIds, setDeletedMediaIds] = useState<number[]>([]);

    const [canLeaveFeedback, setCanLeaveFeedback] = useState<boolean>(false);

    const [destinationAddress, setDestinationAddress] = useState('');
    const [destinationCoords, setDestinationCoords] = useState<{ lat: number; lng: number } | null>(null);
    const [transportMode, setTransportMode] = useState<'walking' | 'transit'>('walking');
    const [isRoutingLoading, setIsRoutingLoading] = useState(false);

    const [fullScreen, setFullScreen] = useState(false);
    const [rentalMode, setRentalMode] = useState<'single' | 'multi'>('single');

    const geocodeAddress = async (address: string) => {
        if (!address.trim()) return;
        setIsRoutingLoading(true);
        try {
            const response = await fetch(
                `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(address)}&limit=1`
            );
            const data = await response.json();
            if (data.length > 0) {
                const { lat, lon } = data[0];
                setDestinationCoords({ lat: parseFloat(lat), lng: parseFloat(lon) });
            } else {
                alert('Адрес не найден');
            }
        } catch (error) {
            console.error('Geocoding error', error);
        } finally {
            setIsRoutingLoading(false);
        }
    };

    const loadFeedbacks = async (page: number = 1) => {
        if (!id) return;
        try {
            const data = await fetchFeedbacks(Number(id), page);
            setFeedbacks(data);
        } catch (err) {
            setError('Не удалось загрузить отзывы');
        }
    };

    useEffect(() => {
        loadFeedbacks();
    }, [id]);

    useEffect(() => {
        const checkCanLeaveFeedback = async () => {
            if (!id || !isAuthenticated) {
                setCanLeaveFeedback(false);
                return;
            }

            try {
                setTimeout(async () => {
                    const response = await checkCanLeaveFeedbackApi(Number(id));
                    setCanLeaveFeedback(response);
                }, 500);
            } catch (err) {
                setCanLeaveFeedback(false);
            }
        };

        checkCanLeaveFeedback();
    }, [id, isAuthenticated, feedbacks.data.length]);


    const handlePageChange = (e: React.ChangeEvent<unknown>, page: number) => {
        loadFeedbacks(page);
    };

    const handleSubmitFeedback = async () => {
        if (!id || !rating || feedbackText.length < 5) {
            setError('Заполните все поля (минимум 5 символов в отзыве)');
            return;
        }

        try {
            const formData = new FormData();
            formData.append('feedbackText', feedbackText);
            formData.append('rating', rating.toString());

            if (photos.length > 0) {
                photos.forEach((photo) => {
                    formData.append('photos', photo);
                });
            }

            if (video) {
                formData.append('video', video);
            }

            if (deletedMediaIds.length > 0) {
                formData.append('deletedMediaIds', JSON.stringify(deletedMediaIds));
            }

            if (isEditing && editingFeedbackId) {
                await updateFeedbackWithMedia(editingFeedbackId, formData);
            } else {
                await createFeedbackWithMedia(Number(id), formData);
                setCanLeaveFeedback(false);
            }

            resetForm();
            loadFeedbacks(feedbacks.page);
        } catch (err: any) {
            setError(err.response?.data?.message || 'Ошибка при сохранении отзыва');
        }
    };

    const resetForm = () => {
        setFeedbackText('');
        setRating(null);
        setIsEditing(false);
        setEditingFeedbackId(null);
        setPhotos([]);
        setVideo(null);
        setDeletedMediaIds([]);
        setError('');
    };

    const handleEditFeedback = (feedback: Feedback) => {
        setFeedbackText(feedback.feedbackText);
        setRating(feedback.rating);
        setIsEditing(true);
        setEditingFeedbackId(feedback.id);
        setDeletedMediaIds([]);
    };

    const handleMediaChange = (
        newPhotos: File[],
        newVideo?: File,
        newDeletedMediaIds?: number[]
    ) => {
        setPhotos(newPhotos);
        setVideo(newVideo || null);
        if (newDeletedMediaIds) {
            setDeletedMediaIds(newDeletedMediaIds);
        }
    };


    const handleOpenDeleteDialog = (feedbackId: number) => {
        setDeleteDialog({
            open: true,
            feedbackId,
            itemName: 'отзыв'
        });
    };

    const handleCloseDeleteDialog = (confirm: boolean) => {
        if (confirm && deleteDialog.feedbackId) {
            performDeleteFeedback(deleteDialog.feedbackId);
        }
        setDeleteDialog({ open: false, feedbackId: null, itemName: '' });
    };

    const performDeleteFeedback = async (feedbackId: number) => {
        try {
            await deleteFeedback(feedbackId);
            loadFeedbacks(feedbacks.page);

            if (id && isAuthenticated) {
                try {
                    const response = await checkCanLeaveFeedbackApi(Number(id));
                    setCanLeaveFeedback(response);
                } catch (err) {
                    console.error('Ошибка при проверке возможности оставить отзыв:', err);
                }
            }
        } catch (err) {
            setError('Не удалось удалить отзыв');
        }
    };

    useEffect(() => {
        const loadData = async () => {
            setLoading(true);
            try {
                if (id) {
                    const data = await fetchCoworkingById(Number(id));
                    setCoworking(data);

                    if (data.categoryId) {
                        const catData = await fetchCategoryById(data.categoryId);
                        setCategory(catData);
                    }
                    if (data.locationId) {
                        const locData = await fetchLocationById(data.locationId);
                        setLocation(locData);
                    }
                }
            } catch (error) {
                console.error('Error fetching data:', error);
            } finally {
                setLoading(false);
            }
        };

        loadData();
    }, [id]);

    if (loading) {
        return (
            <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
                <Box sx={{ display: 'flex', justifyContent: 'center', mt: 8 }}>
                    <Zoom in={true}>
                        <Box sx={{ textAlign: 'center' }}>
                            <CircularProgress size={60} thickness={4} />
                            <Typography variant="h6" sx={{ mt: 2, color: 'text.secondary' }}>
                                Загрузка данных о коворкинге...
                            </Typography>
                        </Box>
                    </Zoom>
                </Box>
            </Container>
        );
    }

    if (!coworking) {
        return (
            <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
                <Fade in={true}>
                    <Alert severity="error" sx={{ borderRadius: 2 }}>
                        Коворкинг не найден
                    </Alert>
                </Fade>
            </Container>
        );
    }

    const handleBack = () => {
        navigate(`/coworkings`);
    };

    const avgRating = coworking.avgRating || 0;
    const ratingCount = coworking.ratingCount || 0;
    const hasRating = ratingCount > 0 && avgRating > 0;

    const updateFeedbackReaction = (
        feedbackId: number,
        reaction: 'LIKE' | 'DISLIKE' | null,
        likes: number,
        dislikes: number
    ) => {
        setFeedbacks(prev => ({
            ...prev,
            data: prev.data.map(feedback =>
                feedback.id === feedbackId
                    ? { ...feedback, userReaction: reaction, likes, dislikes }
                    : feedback
            )
        }));
    };

    const handleCloseMap = () => {
        setMapModalOpen(false);
        setDestinationAddress('');
        setDestinationCoords(null);
        setTransportMode('walking');
    };

    return (
        <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
            {/* Заголовок и кнопка назад */}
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
                        Назад к коворкингам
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
                                <BusinessCenterIcon sx={{ fontSize: 40 }} />
                                {coworking.name}
                            </Typography>
                            <Typography variant="h6" color="text.secondary" sx={{ mt: 1 }}>
                                Детальная информация о коворкинге
                            </Typography>
                        </Box>
                    </Box>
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
            </Box>

            {/* Галерея изображений */}
            <Fade in={true} timeout={1000}>
                <Box>
                    {coworking.Pictures && coworking.Pictures.length > 0 ? (
                        <Box sx={{
                            borderRadius: 3,
                            overflow: 'hidden',
                            mb: 4,
                            boxShadow: '0 8px 32px rgba(0,0,0,0.12)'
                        }}>
                            <Swiper
                                modules={[Navigation, Pagination, Autoplay]}
                                spaceBetween={30}
                                slidesPerView={1}
                                navigation
                                pagination={{ clickable: true }}
                                autoplay={{ delay: 5000 }}
                                style={{
                                    '--swiper-pagination-color': '#1976d2',
                                    '--swiper-navigation-color': '#1976d2',
                                } as React.CSSProperties & Record<string, string>}
                            >
                                {coworking.Pictures.map((image, index) => (
                                    <SwiperSlide key={index}>
                                        <img
                                            src={`${typeof image === 'string' ? image : image.linkToPicture}`}
                                            alt={`${coworking.name} - фото ${index + 1}`}
                                            style={{
                                                width: '100%',
                                                height: '500px',
                                                objectFit: 'cover',
                                                display: 'block'
                                            }}
                                        />
                                    </SwiperSlide>
                                ))}
                            </Swiper>
                        </Box>
                    ) : (
                        <Paper
                            sx={{
                                height: 300,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                borderRadius: 3,
                                mb: 4,
                                background: 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)'
                            }}
                        >
                            <Typography variant="h6" color="text.secondary">
                                Нет изображений
                            </Typography>
                        </Paper>
                    )}
                </Box>
            </Fade>

            <Box sx={{
                display: 'flex',
                flexDirection: { xs: 'column', md: 'row' },
                gap: 4,
                mt: 4
            }}>
                {/* Левая колонка - описание, оборудование и бронирование */}
                <Box sx={{ width: { md: '65%' }, flexShrink: 0 }}>
                    <Zoom in={true} timeout={1200}>
                        <Paper
                            sx={{
                                p: 4,
                                borderRadius: 3,
                                boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
                                background: 'linear-gradient(135deg, #f8f9fa 0%, #ffffff 100%)'
                            }}
                        >
                            <Typography variant="h5" gutterBottom sx={{ fontWeight: 600, mb: 3, display: 'flex', alignItems: 'center', gap: 1 }}>
                                Описание
                            </Typography>
                            <Typography variant="body1" paragraph sx={{ lineHeight: 1.7, whiteSpace: 'pre-line', fontSize: '1.1rem' }}>
                                {coworking.description}
                            </Typography>

                            {/* Оборудование */}
                            {coworking.Facilities && coworking.Facilities.length > 0 && (
                                <Box sx={{ mt: 4 }}>
                                    <Typography variant="h5" gutterBottom sx={{ fontWeight: 600, mb: 3, display: 'flex', alignItems: 'center', gap: 1 }}>
                                        Оборудование
                                    </Typography>

                                    <Paper
                                        sx={{
                                            border: '1px solid',
                                            borderColor: 'divider',
                                            borderRadius: 2,
                                            overflow: 'hidden',
                                            boxShadow: '0 2px 12px rgba(0,0,0,0.06)'
                                        }}
                                    >
                                        {/* Заголовки таблицы */}
                                        <Box
                                            sx={{
                                                display: 'flex',
                                                p: 2,
                                                backgroundColor: 'primary.50',
                                                borderBottom: '1px solid',
                                                borderColor: 'divider',
                                                fontWeight: 600
                                            }}
                                        >
                                            <Box sx={{ flex: '2 1 0%', minWidth: 0 }}>
                                                <Typography variant="subtitle1" fontWeight={600}>
                                                    Название
                                                </Typography>
                                            </Box>
                                            <Box sx={{ flex: '1 1 0%', minWidth: 0, textAlign: 'center' }}>
                                                <Typography variant="subtitle1" fontWeight={600}>
                                                    Количество
                                                </Typography>
                                            </Box>
                                            <Box sx={{ flex: '2 1 0%', minWidth: 0 }}>
                                                <Typography variant="subtitle1" fontWeight={600}>
                                                    Характеристики
                                                </Typography>
                                            </Box>
                                        </Box>

                                        {/* Строки с оборудованием */}
                                        {coworking.Facilities.map((facility, index) => (
                                            <Fade in={true} timeout={800 + index * 100} key={facility.id}>
                                                <Box
                                                    sx={{
                                                        display: 'flex',
                                                        p: 2,
                                                        alignItems: 'center',
                                                        borderBottom: index < (coworking.Facilities!.length) - 1 ? '1px solid' : 'none',
                                                        borderColor: 'divider',
                                                        transition: 'all 0.3s ease',
                                                        '&:hover': {
                                                            backgroundColor: 'grey.50',
                                                            transform: 'translateX(4px)'
                                                        }
                                                    }}
                                                >
                                                    <Box sx={{ flex: '2 1 0%', minWidth: 0, pr: 2 }}>
                                                        <Typography variant="body1" fontWeight={500}>
                                                            {facility.FacilityType.name}
                                                        </Typography>
                                                        <Typography variant="body2" color="text.secondary">
                                                            {facility.FacilityType.FacilityCategory.name}
                                                        </Typography>
                                                    </Box>

                                                    <Box sx={{ flex: '1 1 0%', minWidth: 0, textAlign: 'center' }}>
                                                        <Chip
                                                            label={`${facility.quantity} шт.`}
                                                            color="primary"
                                                            variant="filled"
                                                            size="medium"
                                                            sx={{ fontWeight: 600 }}
                                                        />
                                                    </Box>

                                                    <Box sx={{ flex: '2 1 0%', minWidth: 0 }}>
                                                        {facility.FacilityType.Properties && facility.FacilityType.Properties.length > 0 ? (
                                                            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                                                                {facility.FacilityType.Properties.map((property) => (
                                                                    <Chip
                                                                        key={property.id}
                                                                        label={`${property.name}: ${property.value}`}
                                                                        size="small"
                                                                        variant="outlined"
                                                                        color="secondary"
                                                                    />
                                                                ))}
                                                            </Box>
                                                        ) : (
                                                            <Typography variant="body2" color="text.secondary" fontStyle="italic">
                                                                Нет характеристик
                                                            </Typography>
                                                        )}
                                                    </Box>
                                                </Box>
                                            </Fade>
                                        ))}
                                    </Paper>
                                </Box>
                            )}

                            {/* Форма бронирования под оборудованием */}
                            <Zoom in={isAuthenticated} timeout={1600}>
                                <Box sx={{ mt: 4 }}>
                                    {isAuthenticated && (
                                        <Box>
                                            {/* Переключатель режимов аренды */}
                                            <Box sx={{ mb: 3, display: 'flex', justifyContent: 'center' }}>
                                                <ToggleButtonGroup
                                                    value={rentalMode}
                                                    exclusive
                                                    onChange={(e, newMode) => {
                                                        if (newMode) setRentalMode(newMode);
                                                    }}
                                                    size="medium"
                                                    sx={{
                                                        borderRadius: 2,
                                                        '& .MuiToggleButtonGroup-grouped': {
                                                            borderRadius: 2,
                                                        }
                                                    }}
                                                >
                                                    <ToggleButton
                                                        value="single"
                                                        sx={{
                                                            px: 3,
                                                            '&.Mui-selected': {
                                                                backgroundColor: 'primary.main',
                                                                color: 'white',
                                                                '&:hover': {
                                                                    backgroundColor: 'primary.dark',
                                                                }
                                                            }
                                                        }}
                                                    >
                                                        На 1 день
                                                    </ToggleButton>
                                                    <ToggleButton
                                                        value="multi"
                                                        sx={{
                                                            px: 3,
                                                            '&.Mui-selected': {
                                                                backgroundColor: 'primary.main',
                                                                color: 'white',
                                                                '&:hover': {
                                                                    backgroundColor: 'primary.dark',
                                                                }
                                                            }
                                                        }}
                                                    >
                                                        На несколько дней
                                                    </ToggleButton>
                                                </ToggleButtonGroup>
                                            </Box>

                                            {/* Форма бронирования */}
                                            {rentalMode === 'single' ? (
                                                <BookingForm
                                                    coworkingId={coworking.id}
                                                    price={coworking.price || 0}
                                                    openingTime={new Date(coworking.openingTime)}
                                                    closingTime={new Date(coworking.closingTime)}
                                                />
                                            ) : (
                                                <MultiDayBookingForm
                                                    coworkingId={coworking.id}
                                                    price={coworking.price || 0}
                                                    openingTime={new Date(coworking.openingTime)}
                                                    closingTime={new Date(coworking.closingTime)}
                                                />
                                            )}
                                        </Box>
                                    )}
                                </Box>
                            </Zoom>
                        </Paper>
                    </Zoom>
                </Box>

                {/* Правая колонка - детали коворкинга */}
                <Box sx={{ width: { md: '35%' }, flexShrink: 0 }}>
                    <Stack spacing={3}>
                        {/* Детали коворкинга без заголовка "Информация" */}
                        <Zoom in={true} timeout={1400}>
                            <Paper
                                sx={{
                                    p: 3,
                                    borderRadius: 3,
                                    boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
                                    background: 'linear-gradient(135deg, #f8f9fa 0%, #ffffff 100%)'
                                }}
                            >
                                <Stack spacing={2}>
                                    {[
                                        { icon: <BusinessCenterIcon color="primary" />, label: 'Категория:', value: category?.name || 'Не указано', chip: true },
                                        {
                                            icon: <LocationOnIcon color="primary" />,
                                            label: 'Адрес:',
                                            value: location ? (
                                                <Box display="flex" flexDirection="column" gap={1}>
                                                    <Box>
                                                        {[location.city, location.street, location.addres].map((line, i) => (
                                                            <Typography key={i} variant="body2">{line}</Typography>
                                                        ))}
                                                    </Box>
                                                    {location.latitude && location.longitude && (
                                                        <Button
                                                            variant="outlined"
                                                            size="small"
                                                            onClick={() => setMapModalOpen(true)}
                                                        >
                                                            На карте
                                                        </Button>
                                                    )}
                                                </Box>
                                            ) : 'Не указано'
                                        },
                                        { icon: <PeopleIcon color="primary" />, label: 'Вместимость:', value: `${coworking.capacity} человек` },
                                        { icon: <AccessTimeIcon color="primary" />, label: 'Часы работы:',
                                            value: `${new Date(coworking.openingTime).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })} — ${new Date(coworking.closingTime).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}`
                                        },
                                        { icon: <CalendarTodayIcon color="primary" />, label: 'Дата открытия:',
                                            value: new Date(coworking.dateWhenOpen).toLocaleDateString('ru-RU', { year: 'numeric', month: 'long', day: 'numeric' })
                                        },
                                        ...(hasRating ? [{
                                            icon: <StarIcon sx={{ color: '#FFD700' }} />,
                                            label: 'Рейтинг:',
                                            value: `${coworking.avgRating.toFixed(1)} (${ratingCount} оценок)`
                                        }] : []),
                                    ].map((item, index) => (
                                        <Fade in={true} timeout={1000 + index * 200} key={index}>
                                            <DetailItem>
                                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, width: '100%' }}>
                                                    {item.icon}
                                                    <Typography variant="subtitle1" sx={{ minWidth: 120, fontWeight: 500 }}>
                                                        {item.label}
                                                    </Typography>
                                                        {item.chip ? (
                                                            <Chip
                                                                label={item.value}
                                                                color="primary"
                                                                variant="filled"
                                                                sx={{ fontWeight: 600 }}
                                                            />
                                                        ) : (
                                                            <Box component="span" sx={{ typography: 'body1' }}>
                                                        {item.value}
                                                    </Box>
                                                        )}
                                                    </Box>
                                            </DetailItem>
                                        </Fade>
                                    ))}

                                    {/* Статус и цена */}
                                    <Fade in={true} timeout={1800}>
                                        <DetailItem>
                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, width: '100%' }}>
                                                <Typography variant="subtitle1" sx={{ minWidth: 120, fontWeight: 500 }}>
                                                    Статус:
                                                </Typography>
                                                <Chip
                                                    label={coworking.status ? 'Открыто' : 'Закрыто'}
                                                    color={coworking.status ? 'success' : 'error'}
                                                    sx={{ fontWeight: 600 }}
                                                />
                                            </Box>
                                        </DetailItem>
                                    </Fade>

                                    <Fade in={true} timeout={2000}>
                                        <DetailItem sx={{ backgroundColor: 'primary.50', border: '2px solid', borderColor: 'primary.main' }}>
                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, width: '100%' }}>
                                                <Typography variant="subtitle1" sx={{ minWidth: 120, fontWeight: 600, color: 'primary.main' }}>
                                                    Цена:
                                                </Typography>
                                                <Typography variant="h6" sx={{ color: 'primary.main', fontWeight: 700 }}>
                                                    {coworking.price} рублей / час
                                                </Typography>
                                            </Box>
                                        </DetailItem>
                                    </Fade>
                                </Stack>
                            </Paper>
                        </Zoom>

                        {/* Кнопки сравнения */}
                        <Fade in={true} timeout={1800}>
                            <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                                <CompareButton id={coworking.id} />
                                <CompareToggleBtn />
                            </Box>
                        </Fade>

                        {/* Кнопки поделиться */}
                        <Fade in={true} timeout={2000}>
                            <Box>
                                <ShareButtons
                                    title={coworking.name}
                                    description={coworking.description}
                                />
                            </Box>
                        </Fade>

                    </Stack>
                </Box>
            </Box>

            {/* Отзывы */}
            <Zoom in={true} timeout={2000}>
                <FeedbacksContainer>
                    <Typography variant="h5" gutterBottom sx={{ mb: 4, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 1 }}>
                        Отзывы ({feedbacks.total})
                    </Typography>

                    {(canLeaveFeedback || isEditing) && isAuthenticated && (
                        <Fade in={true}>
                            <Paper sx={{ p: 3, mb: 4, borderRadius: 2, backgroundColor: 'grey.50' }}>
                                <TextField
                                    fullWidth
                                    multiline
                                    rows={4}
                                    value={feedbackText}
                                    onChange={(e) => setFeedbackText(e.target.value)}
                                    label="Ваш отзыв"
                                    variant="outlined"
                                    sx={{ mb: 2 }}
                                />

                                {/* Компонент загрузки медиа */}
                                <FeedbackMediaUploader
                                    existingMedia={isEditing && editingFeedbackId
                                        ? feedbacks.data.find(f => f.id === editingFeedbackId)?.media || []
                                        : []
                                    }
                                    onMediaChange={handleMediaChange}
                                    maxPhotos={5}
                                />

                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap', mt: 2 }}>
                                    <Rating
                                        value={rating}
                                        onChange={(_, newValue) => setRating(newValue)}
                                        precision={1}
                                        size="large"
                                    />
                                    <Button
                                        variant="contained"
                                        onClick={handleSubmitFeedback}
                                        disabled={!rating || feedbackText.length < 5}
                                        sx={{
                                            borderRadius: 2,
                                            textTransform: 'none',
                                            fontWeight: 600,
                                            px: 4
                                        }}
                                    >
                                        {isEditing ? 'Сохранить изменения' : 'Оставить отзыв'}
                                    </Button>
                                    {(isEditing || photos.length > 0 || video) && (
                                        <Button
                                            variant="outlined"
                                            onClick={resetForm}
                                            sx={{ borderRadius: 2, textTransform: 'none' }}
                                        >
                                            Отмена
                                        </Button>
                                    )}
                                </Box>
                                {error && <Alert severity="error" sx={{ mt: 2, borderRadius: 2 }}>{error}</Alert>}
                            </Paper>
                        </Fade>
                    )}


                    {feedbacks.data.map((feedback, index) => (
                        <Zoom in={true} style={{ transitionDelay: `${index * 100}ms` }} key={feedback.id}>
                            <FeedbackCard>
                                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                    {/* Левая часть - основной контент */}
                                    <Box sx={{ flexGrow: 1, mr: 2 }}>
                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                                            <Typography variant="h6" sx={{ fontWeight: 600 }}>
                                                {feedback?.name || 'Анонимный пользователь'}
                                            </Typography>
                                        </Box>

                                        <Typography variant="body1" sx={{ mt: 1, mb: 2, lineHeight: 1.6 }}>
                                            {feedback.feedbackText}
                                        </Typography>

                                        {/* Медиа отзыва */}
                                        {feedback.media && feedback.media.length > 0 && (
                                            <Box sx={{ mt: 2, mb: 2 }}>
                                                <FeedbackMediaViewer media={feedback.media} maxDisplay={3} />
                                            </Box>
                                        )}

                                        <FeedbackReactions
                                            feedbackId={feedback.id}
                                            initialLikes={feedback.likes || 0}
                                            initialDislikes={feedback.dislikes || 0}
                                            initialUserReaction={feedback.userReaction}
                                            onReactionUpdate={updateFeedbackReaction}
                                            isAuthenticated={isAuthenticated}
                                        />
                                    </Box>

                                    {/* Правая часть - мета-информация и действия */}
                                    <Box sx={{
                                        display: 'flex',
                                        flexDirection: 'column',
                                        alignItems: 'flex-end',
                                        minWidth: '140px'
                                    }}>
                                        {/* Дата */}
                                        <Typography variant="caption" color="text.secondary" sx={{ mb: 1 }}>
                                            {new Date(feedback.dateOfFeedback).toLocaleDateString('ru-RU', {
                                                year: 'numeric',
                                                month: 'long',
                                                day: 'numeric'
                                            })}
                                        </Typography>

                                        {/* Рейтинг */}
                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 2 }}>
                                            <Rating value={feedback.rating} readOnly size="small" />
                                            <Typography variant="caption" color="text.secondary">
                                                {feedback.rating.toFixed(1)}
                                            </Typography>
                                        </Box>

                                        {/* Медиа статистика */}
                                        {feedback.media && feedback.media.length > 0 && (
                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 2 }}>
                                                <Typography variant="caption" color="text.secondary">
                                                    {feedback.media.filter(m => m.mediaType === 'PHOTO').length} фото
                                                    {feedback.media.some(m => m.mediaType === 'VIDEO') && ', 1 видео'}
                                                </Typography>
                                            </Box>
                                        )}

                                        {/* Кнопки действий */}
                                        {roleId === feedback.userId && (
                                            <Box sx={{ display: 'flex', gap: 1 }}>
                                                <IconButton
                                                    size="small"
                                                    onClick={() => handleEditFeedback(feedback)}
                                                    sx={{
                                                        backgroundColor: 'primary.light',
                                                        color: 'white',
                                                        '&:hover': { backgroundColor: 'primary.main' }
                                                    }}
                                                >
                                                    <EditIcon fontSize="small" />
                                                </IconButton>
                                                <IconButton
                                                    size="small"
                                                    onClick={() => handleOpenDeleteDialog(feedback.id)}
                                                    sx={{
                                                        backgroundColor: 'error.light',
                                                        color: 'white',
                                                        '&:hover': { backgroundColor: 'error.main' }
                                                    }}
                                                >
                                                    <DeleteIcon fontSize="small" />
                                                </IconButton>
                                            </Box>
                                        )}
                                    </Box>
                                </Box>
                            </FeedbackCard>
                        </Zoom>
                    ))}

                    {feedbacks.totalPages > 1 && (
                        <Fade in={true}>
                            <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
                                <Stack spacing={2} alignItems="center">
                                    <MuiPagination
                                        count={feedbacks.totalPages}
                                        page={feedbacks.page}
                                        onChange={handlePageChange}
                                        color="primary"
                                        showFirstButton
                                        showLastButton
                                    />
                                </Stack>
                            </Box>
                        </Fade>
                    )}
                </FeedbacksContainer>
            </Zoom>

            <ConfirmDeleteDialog
                open={deleteDialog.open}
                itemName={deleteDialog.itemName}
                onClose={handleCloseDeleteDialog}
            />

            {/* Модальное окно с картой и построением маршрута */}
            {location && location.latitude && location.longitude && (
                <Dialog
                    open={mapModalOpen}
                    onClose={handleCloseMap}
                    maxWidth="lg"
                    fullWidth
                    fullScreen={fullScreen}
                    TransitionComponent={Fade}
                    PaperProps={{
                        sx: {
                            borderRadius: fullScreen ? 0 : 3,
                            boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
                            height: fullScreen ? '100vh' : '80vh',
                            transition: 'all 0.3s ease'
                        }
                    }}
                >
                    <DialogTitle sx={{ backgroundColor: 'primary.main', color: 'white', py: 2 }}>
                        <Box display="flex" justifyContent="space-between" alignItems="center">
                            <Typography variant="h5" fontWeight={600}>
                                📍 {coworking.name} — расположение
                            </Typography>
                            <Box>
                                <IconButton
                                    onClick={() => setFullScreen(!fullScreen)}
                                    sx={{ color: 'white', mr: 1 }}
                                >
                                    {fullScreen ? <CloseFullscreenIcon /> : <OpenInFullIcon />}
                                </IconButton>
                                <IconButton onClick={handleCloseMap} sx={{ color: 'white' }}>
                                    <CloseIcon />
                                </IconButton>
                            </Box>
                        </Box>
                    </DialogTitle>
                    <DialogContent sx={{ p: 0, display: 'flex', flexDirection: 'column', height: '100%' }}>
                        <Box sx={{ p: 2, backgroundColor: 'background.paper', borderBottom: '1px solid', borderColor: 'divider' }}>
                            <Typography variant="subtitle1" gutterBottom>
                                Построить маршрут от коворкинга
                            </Typography>
                            <Box sx={{ display: 'flex', gap: 1 }}>
                                <TextField
                                    label="Куда вы хотите доехать?"
                                    value={destinationAddress}
                                    onChange={(e) => setDestinationAddress(e.target.value)}
                                    fullWidth
                                    size="small"
                                    onKeyPress={(e) => e.key === 'Enter' && geocodeAddress(destinationAddress)}
                                    disabled={isRoutingLoading}
                                    InputProps={{
                                        endAdornment: isRoutingLoading ? (
                                            <CircularProgress size={20} />
                                        ) : null,
                                    }}
                                />
                                <Button
                                    variant="contained"
                                    onClick={() => geocodeAddress(destinationAddress)}
                                    disabled={isRoutingLoading || !destinationAddress.trim()}
                                    sx={{ minWidth: 'auto', px: 3 }}
                                >
                                    Найти
                                </Button>
                            </Box>
                            <Box sx={{ display: 'flex', gap: 1, mt: 2, flexWrap: 'wrap' }}>
                                <Button
                                    variant={transportMode === 'walking' ? 'contained' : 'outlined'}
                                    onClick={() => setTransportMode('walking')}
                                    disabled={!destinationCoords}
                                >
                                    Пешком
                                </Button>
                                <Button
                                    variant={transportMode === 'transit' ? 'contained' : 'outlined'}
                                    onClick={() => setTransportMode('transit')}
                                    disabled={!destinationCoords}
                                >
                                    Общественный транспорт
                                </Button>
                            </Box>

                            {transportMode === 'transit' && destinationCoords && (
                                <Fade in>
                                    <Alert severity="info" sx={{ mt: 2 }}>
                                        <Typography variant="body2" gutterBottom>
                                            Маршруты общественного транспорта доступны во внешних сервисах:
                                        </Typography>
                                        <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
                                            <Button
                                                size="small"
                                                variant="outlined"
                                                href={`https://yandex.ru/maps/?rtext=${location.latitude},${location.longitude}~${destinationCoords.lat},${destinationCoords.lng}&rtt=mt`}
                                                target="_blank"
                                                rel="noopener"
                                            >
                                                Яндекс.Карты
                                            </Button>
                                            <Button
                                                size="small"
                                                variant="outlined"
                                                href={`https://www.google.com/maps/dir/${location.latitude},${location.longitude}/${destinationCoords.lat},${destinationCoords.lng}/@data=!3m1!4b1!4m2!4m1!3e3`}
                                                target="_blank"
                                                rel="noopener"
                                            >
                                                Google Maps
                                            </Button>
                                        </Stack>
                                    </Alert>
                                </Fade>
                            )}

                            {destinationCoords && (
                                <Button
                                    sx={{ mt: 2 }}
                                    fullWidth
                                    variant="contained"
                                    onClick={() => {
                                        setDestinationAddress('');
                                        setDestinationCoords(null);
                                    }}
                                >
                                    Сбросить маршрут
                                </Button>
                            )}
                        </Box>

                        <Box sx={{ flex: 1, position: 'relative' }}>
                            <MapContainer
                                center={[location.latitude, location.longitude]}
                                zoom={15}
                                style={{ height: '100%', width: '100%' }}
                                scrollWheelZoom={true}
                            >
                                <LayersControl position="topright">
                                    <LayersControl.BaseLayer checked name="OpenStreetMap">
                                        <TileLayer
                                            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                                            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                                        />
                                    </LayersControl.BaseLayer>
                                    <LayersControl.BaseLayer name="Спутник">
                                        <TileLayer
                                            url="https://{s}.google.com/vt/lyrs=s&x={x}&y={y}&z={z}"
                                            subdomains={['mt1','mt2','mt3']}
                                            attribution='&copy; Google'
                                        />
                                    </LayersControl.BaseLayer>
                                </LayersControl>

                                <Marker
                                    position={[location.latitude, location.longitude]}
                                    icon={L.divIcon({
                                        html: `
                <div style="
                  background-color: #1976d2;
                  color: white;
                  padding: 8px 12px;
                  border-radius: 20px;
                  font-weight: bold;
                  font-size: 14px;
                  border: 3px solid white;
                  box-shadow: 0 2px 10px rgba(0,0,0,0.3);
                  white-space: nowrap;
                ">
                  🏢 ${coworking.name}
                </div>
              `,
                                        className: 'custom-div-icon',
                                        iconSize: [100, 40],
                                        iconAnchor: [50, 40]
                                    })}
                                >
                                    <Popup>
                                        <Box sx={{ minWidth: 200 }}>
                                            <Typography variant="h6" gutterBottom>
                                                {coworking.name}
                                            </Typography>
                                            <Typography variant="body2" gutterBottom>
                                                {location.city}, {location.street}, {location.addres}
                                            </Typography>
                                            <Button
                                                variant="contained"
                                                size="small"
                                                fullWidth
                                                sx={{ mt: 1, borderRadius: 2 }}
                                                onClick={() => setMapModalOpen(false)}
                                            >
                                                Закрыть карту
                                            </Button>
                                        </Box>
                                    </Popup>
                                </Marker>

                                {destinationCoords && transportMode === 'walking' && (
                                    <Routing
                                        from={{ lat: location.latitude, lng: location.longitude }}
                                        to={destinationCoords}
                                    />
                                )}
                            </MapContainer>
                        </Box>
                    </DialogContent>
                </Dialog>
            )}
        </Container>
    );
};

export default CoworkingDetailPage;