import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { fetchCoworkingById } from '../../api/coworking';
import { Coworking } from '../../types/coworking';
import {
    Container,
    Typography,
    Box,
    Grid,
    Chip,
    Stack,
    styled,
    Button,
    TextField,
    Rating,
    Alert,
    IconButton,
    Dialog, DialogTitle, DialogContent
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

import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import { fetchFeedbacks, createFeedback, updateFeedback, deleteFeedback } from '../../api/feedback';
import { Feedback, FeedbackPagination } from '../../types/feedback';
import { useAuth } from '../../auth/AuthContext';
import MuiPagination from '@mui/material/Pagination';
import {CompareButton} from "../../components/CompareButton";
import {CompareToggleBtn} from "../../components/CompareToggleBtn";
import ConfirmDeleteDialog from "../../components/ConfirmDeleteDialog";
import StarIcon from "@mui/icons-material/Star";
import {LayersControl, MapContainer, Marker, Popup, TileLayer} from "react-leaflet";
import CloseIcon from "@mui/icons-material/Close";
import L from "leaflet";


const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3408';

const DetailItem = styled(Box)(({ theme }) => ({
    display: 'flex',
    gap: theme.spacing(2),
    alignItems: 'center',
    padding: theme.spacing(1.5),
    borderRadius: theme.shape.borderRadius,
    backgroundColor: theme.palette.background.paper,
    boxShadow: theme.shadows[1],
}));

const FeedbacksContainer = styled(Box)(({ theme }) => ({
    marginTop: theme.spacing(6),
    padding: theme.spacing(3),
    backgroundColor: theme.palette.background.paper,
    borderRadius: theme.shape.borderRadius,
    boxShadow: theme.shadows[1],
}));

const FeedbackCard = styled(Box)(({ theme }) => ({
    padding: theme.spacing(2),
    marginBottom: theme.spacing(2),
    border: `1px solid ${theme.palette.divider}`,
    borderRadius: theme.shape.borderRadius,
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

    const handlePageChange = (e: React.ChangeEvent<unknown>, page: number) => {
        loadFeedbacks(page);
    };

    const handleSubmitFeedback = async () => {
        if (!id || !rating || feedbackText.length < 5) {
            setError('Заполните все поля (минимум 5 символов в отзыве)');
            return;
        }

        try {
            const dto = { feedbackText, rating };
            if (isEditing && editingFeedbackId) {
                await updateFeedback(editingFeedbackId, dto);
            } else {
                await createFeedback(Number(id), dto);
            }
            resetForm();
            loadFeedbacks(feedbacks.page);
        } catch (err:any) {
            setError(err.response.data.message);
        }
    };

    const handleEditFeedback = (feedback: Feedback) => {
        setFeedbackText(feedback.feedbackText);
        setRating(feedback.rating);
        setIsEditing(true);
        setEditingFeedbackId(feedback.id);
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
        } catch (err) {
            setError('Не удалось удалить отзыв');
        }
    };

    const resetForm = () => {
        setFeedbackText('');
        setRating(null);
        setIsEditing(false);
        setEditingFeedbackId(null);
        setError('');
    };

    const canLeaveFeedback = true;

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
            <Container maxWidth="lg" sx={{ mt: 4, textAlign: 'center' }}>
                <Typography variant="h6">Загрузка данных о коворкинге...</Typography>
            </Container>
        );
    }

    if (!coworking) {
        return (
            <Container maxWidth="lg" sx={{ mt: 4, textAlign: 'center' }}>
                <Typography variant="h6">Коворкинг не найден</Typography>
            </Container>
        );
    }

    const handleBack = () => {
        navigate(`/coworkings`);
    };

    const avgRating = coworking.avgRating || 0;
    const ratingCount = coworking.ratingCount || 0;

    const hasRating = ratingCount > 0 && avgRating > 0;

    return (
        <Container maxWidth="lg" sx={{ py: 4 }}>
            <Button onClick={handleBack} color='inherit' variant="contained">
                Назад
            </Button>

            <Typography
                variant="h3"
                gutterBottom
                sx={{
                    fontWeight: 700,
                    color: 'black',
                    textAlign: 'center',
                    mb: 4
                }}
            >
                {coworking.name}
            </Typography>

            {coworking.Pictures && coworking.Pictures.length > 0 ? (
                <Box sx={{
                    borderRadius: 2,
                    overflow: 'hidden',
                    mb: 4,
                    boxShadow: 3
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
                <Box sx={{
                    height: 300,
                    bgcolor: 'grey.100',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: 2,
                    mb: 4
                }}>
                    <Typography variant="h6" color="text.secondary">
                        Нет изображений
                    </Typography>
                </Box>
            )}

            <Box sx={{
                display: 'flex',
                flexDirection: { xs: 'column', md: 'row' },
                gap: 4,
                mt: 4
            }}>
                <Box sx={{
                    width: { md: '65%' },
                    flexShrink: 0
                }}>
                    <Typography variant="h5" gutterBottom sx={{ fontWeight: 600, mb: 2 }}>
                        Описание
                    </Typography>
                    <Typography variant="body1" paragraph sx={{ lineHeight: 1.7, whiteSpace: 'pre-line' }}>
                        {coworking.description}
                    </Typography>

                    {/* Оборудование - компактный табличный вид */}
                    {coworking.Facilities && coworking.Facilities.length > 0 && (
                        <Box sx={{ mt: 4 }}>
                            <Typography variant="h5" gutterBottom sx={{ fontWeight: 600, mb: 2 }}>
                                Оборудование
                            </Typography>

                            <Box
                                sx={{
                                    border: '1px solid',
                                    borderColor: 'divider',
                                    borderRadius: 2,
                                    overflow: 'hidden'
                                }}
                            >
                                {/* Заголовки таблицы */}
                                <Box
                                    sx={{
                                        display: 'flex',
                                        p: 2,
                                        backgroundColor: 'grey.50',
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
                                    <Box
                                        key={facility.id}
                                        sx={{
                                            display: 'flex',
                                            p: 2,
                                            alignItems: 'center',
                                            borderBottom: index < (coworking.Facilities!.length) - 1 ? '1px solid' : 'none',
                                            borderColor: 'divider',
                                            '&:hover': {
                                                backgroundColor: 'grey.50'
                                            }
                                        }}
                                    >
                                        {/* Название и категория */}
                                        <Box sx={{ flex: '2 1 0%', minWidth: 0, pr: 2 }}>
                                            <Typography variant="body1" fontWeight={500}>
                                                {facility.FacilityType.name}
                                            </Typography>
                                            <Typography variant="body2" color="text.secondary">
                                                {facility.FacilityType.FacilityCategory.name}
                                            </Typography>
                                        </Box>

                                        {/* Количество */}
                                        <Box sx={{ flex: '1 1 0%', minWidth: 0, textAlign: 'center' }}>
                                            <Chip
                                                label={`${facility.quantity} шт.`}
                                                color="primary"
                                                variant="outlined"
                                                size="medium"
                                            />
                                        </Box>

                                        {/* Характеристики */}
                                        <Box sx={{ flex: '2 1 0%', minWidth: 0 }}>
                                            {facility.FacilityType.Properties && facility.FacilityType.Properties.length > 0 ? (
                                                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                                                    {facility.FacilityType.Properties.map((property) => (
                                                        <Box
                                                            key={property.id}
                                                            sx={{
                                                                display: 'inline-flex',
                                                                alignItems: 'center',
                                                                backgroundColor: 'primary.50',
                                                                borderRadius: 1,
                                                                px: 1,
                                                                py: 0.5
                                                            }}
                                                        >
                                                            <Typography variant="body2" sx={{ fontSize: '0.875rem' }}>
                                                                <strong>{property.name}:</strong> {property.value}
                                                            </Typography>
                                                        </Box>
                                                    ))}
                                                </Box>
                                            ) : (
                                                <Typography variant="body2" color="text.secondary" fontStyle="italic">
                                                    Нет характеристик
                                                </Typography>
                                            )}
                                        </Box>
                                    </Box>
                                ))}
                            </Box>
                        </Box>
                    )}

                    <DetailItem sx={{ mt: 3 }}>
                        <Typography variant="subtitle1" sx={{ minWidth: 120, fontWeight: 500 }}>
                            Аренда:
                        </Typography>
                        <BookingForm
                            coworkingId={coworking.id}
                            price={coworking.price || 0}
                            openingTime={new Date(coworking.openingTime)}
                            closingTime={new Date(coworking.closingTime)}
                        />
                    </DetailItem>
                </Box>

                <Box sx={{
                    width: { md: '35%' },
                    flexShrink: 0
                }}>
                    <Stack spacing={2}>
                        <DetailItem>
                            <Typography variant="subtitle1" sx={{ minWidth: 120, fontWeight: 500 }}>
                                Категория:
                            </Typography>
                            <Chip
                                label={category?.name || 'Не указано'}
                                color="primary"
                                variant="outlined"
                            />
                        </DetailItem>

                        <DetailItem>
                            <Typography variant="subtitle1" sx={{ minWidth: 120, fontWeight: 500 }}>
                                Адрес:
                            </Typography>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
                                <Typography>
                                    {location ?
                                        `${location.city}, ${location.street}, ${location.addres}` :
                                        'Не указано'
                                    }
                                </Typography>
                                {location && location.latitude && location.longitude && (
                                    <Button
                                        variant="outlined"
                                        size="small"
                                        onClick={() => setMapModalOpen(true)}
                                        sx={{ ml: 1 }}
                                    >
                                        Показать на карте
                                    </Button>
                                )}
                            </Box>
                        </DetailItem>

                        <DetailItem>
                            <Typography variant="subtitle1" sx={{ minWidth: 120, fontWeight: 500 }}>
                                Цена:
                            </Typography>
                            <Typography>
                                {coworking.price} рублей / час
                            </Typography>
                        </DetailItem>

                        {hasRating && (
                            <DetailItem>
                                <Typography variant="subtitle1" sx={{ minWidth: 120, fontWeight: 500 }}>
                                    Рейтинг:
                                </Typography>
                                <Typography>
                                    {coworking.avgRating.toFixed(1)}
                                </Typography>
                                <StarIcon
                                    sx={{
                                        color: '#FFD700',
                                        fontSize: '1.2rem',
                                        filter: 'drop-shadow(0px 1px 1px rgba(0,0,0,0.2))'
                                    }}
                                />
                            </DetailItem>
                        )}

                        <DetailItem>
                            <Typography variant="subtitle1" sx={{ minWidth: 120, fontWeight: 500 }}>
                                Вместимость:
                            </Typography>
                            <Typography>{coworking.capacity} человек</Typography>
                        </DetailItem>

                        <DetailItem>
                            <Typography variant="subtitle1" sx={{ minWidth: 120, fontWeight: 500 }}>
                                Часы работы:
                            </Typography>
                            <Typography>
                                {new Date(coworking.openingTime).toLocaleTimeString('ru-RU', {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                })}
                                {' — '}
                                {new Date(coworking.closingTime).toLocaleTimeString('ru-RU', {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                })}
                            </Typography>
                        </DetailItem>

                        <DetailItem>
                            <Typography variant="subtitle1" sx={{ minWidth: 120, fontWeight: 500 }}>
                                Статус:
                            </Typography>
                            <Chip
                                label={coworking.status ? 'Открыто' : 'Закрыто'}
                                color={coworking.status ? 'success' : 'error'}
                                sx={{ fontWeight: 500 }}
                            />
                        </DetailItem>

                        <DetailItem>
                            <Typography variant="subtitle1" sx={{ minWidth: 120, fontWeight: 500 }}>
                                Дата открытия:
                            </Typography>
                            <Typography>
                                {new Date(coworking.dateWhenOpen).toLocaleDateString('ru-RU', {
                                    year: 'numeric',
                                    month: 'long',
                                    day: 'numeric'
                                })}
                            </Typography>
                        </DetailItem>
                    </Stack>
                    <CompareButton id={coworking.id} />
                    <Box sx={{}}>
                        <CompareToggleBtn />
                    </Box>
                </Box>
            </Box>

            <FeedbacksContainer>
                <Typography variant="h5" gutterBottom sx={{ mb: 3 }}>
                    Отзывы ({feedbacks.total})
                </Typography>

                {canLeaveFeedback && (
                    <Box sx={{ mb: 4 }}>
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
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                            <Rating
                                value={rating}
                                onChange={(_, newValue) => setRating(newValue)}
                                precision={1}
                            />
                            <Button
                                variant="contained"
                                onClick={handleSubmitFeedback}
                                disabled={!rating || feedbackText.length < 5}
                            >
                                {isEditing ? 'Сохранить изменения' : 'Оставить отзыв'}
                            </Button>
                            {isEditing && (
                                <Button variant="outlined" onClick={resetForm}>
                                    Отмена
                                </Button>
                            )}
                        </Box>
                        {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
                    </Box>
                )}

                {feedbacks.data.map((feedback) => (
                    <FeedbackCard key={feedback.id}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                            <div>
                                <Typography variant="subtitle2" color="text.primary" sx={{ mb: 1 }}>
                                    {feedback?.name || 'Анонимный пользователь'}
                                </Typography>
                                <Rating value={feedback.rating} readOnly />
                                <Typography variant="body1" sx={{ mt: 1 }}>
                                    {feedback.feedbackText}
                                </Typography>
                                <Typography variant="caption" color="text.secondary">
                                    {new Date(feedback.dateOfFeedback).toLocaleDateString('ru-RU')}
                                </Typography>
                            </div>
                            {roleId === feedback.userId && (
                                <div>
                                    <IconButton onClick={() => handleEditFeedback(feedback)}>
                                        <EditIcon />
                                    </IconButton>
                                    <IconButton onClick={() => handleOpenDeleteDialog(feedback.id)}>
                                        <DeleteIcon />
                                    </IconButton>
                                </div>
                            )}
                        </Box>
                    </FeedbackCard>
                ))}

                {feedbacks.totalPages > 1 && (
                    <Box sx={{ display: 'flex', justifyContent: 'center', mt: 3 }}>
                        <Stack spacing={2} alignItems="center">
                            <MuiPagination
                                count={feedbacks.totalPages}
                                page={feedbacks.page}
                                onChange={handlePageChange}
                                color="primary"
                                showFirstButton
                                showLastButton
                            />
                            <Typography>
                                Страница {feedbacks.page} из {feedbacks.totalPages}
                            </Typography>
                        </Stack>
                    </Box>
                )}
            </FeedbacksContainer>

            <ConfirmDeleteDialog
                open={deleteDialog.open}
                itemName={deleteDialog.itemName}
                onClose={handleCloseDeleteDialog}
            />

            {/* Модальное окно с картой */}
            {location && location.latitude && location.longitude && (
                <Dialog
                    open={mapModalOpen}
                    onClose={() => setMapModalOpen(false)}
                    maxWidth="lg"
                    fullWidth
                    sx={{ '& .MuiDialog-paper': { height: '80vh' } }}
                >
                    <DialogTitle>
                        <Box display="flex" justifyContent="space-between" alignItems="center">
                            <Typography variant="h6">
                                {coworking.name} - расположение
                            </Typography>
                            <IconButton onClick={() => setMapModalOpen(false)}>
                                <CloseIcon />
                            </IconButton>
                        </Box>
                    </DialogTitle>
                    <DialogContent sx={{ p: 0 }}>
                        <Box sx={{ height: '100%', width: '100%', position: 'relative' }}>
                            <MapContainer
                                center={[location.latitude, location.longitude]}
                                zoom={15}
                                style={{ height: '100%', width: '100%' }}
                                scrollWheelZoom={true}
                            >
                                <LayersControl position="topright">
                                    {/* Основной слой OSM */}
                                    <LayersControl.BaseLayer checked name="OpenStreetMap">
                                        <TileLayer
                                            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                                            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                                        />
                                    </LayersControl.BaseLayer>

                                    {/* Слой спутниковых снимков */}
                                    <LayersControl.BaseLayer name="Спутник">
                                        <TileLayer
                                            url="https://{s}.google.com/vt/lyrs=s&x={x}&y={y}&z={z}"
                                            subdomains={['mt1','mt2','mt3']}
                                            attribution='&copy; Google'
                                        />
                                    </LayersControl.BaseLayer>

                                    {/* Слой транспортной схемы */}
                                    <LayersControl.BaseLayer name="Транспорт">
                                        <TileLayer
                                            url="https://{s}.tile-cyclosm.openstreetmap.fr/cyclosm/{z}/{x}/{y}.png"
                                            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                                        />
                                    </LayersControl.BaseLayer>
                                </LayersControl>

                                {/* Маркер коворкинга */}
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
                                            <Typography variant="body2" color="text.secondary">
                                                Вместимость: {coworking.capacity} чел.
                                            </Typography>
                                            <Typography variant="body2" color="text.secondary">
                                                Цена: {coworking.price} ₽/час
                                            </Typography>
                                            <Button
                                                variant="contained"
                                                size="small"
                                                fullWidth
                                                sx={{ mt: 1 }}
                                                onClick={() => {
                                                    setMapModalOpen(false);
                                                }}
                                            >
                                                Закрыть карту
                                            </Button>
                                        </Box>
                                    </Popup>
                                </Marker>

                                {/* Слой общественного транспорта (метро) */}
                                <TileLayer
                                    url="https://tileserver.memomaps.de/tilegen/{z}/{x}/{y}.png"
                                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors | Tiles by <a href="https://memomaps.de/">memomaps.de</a>'
                                    opacity={0.7}
                                />
                            </MapContainer>
                        </Box>
                    </DialogContent>
                </Dialog>
            )}

        </Container>
    );
};

export default CoworkingDetailPage;