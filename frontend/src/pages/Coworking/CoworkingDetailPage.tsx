import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { fetchCoworkingById } from '../../api/coworking';
import { Coworking } from '../../types/coworking';
import {Container, Typography, Box, Grid, Chip, Stack, styled, Button} from '@mui/material';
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

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:3000';

const DetailItem = styled(Box)(({ theme }) => ({
    display: 'flex',
    gap: theme.spacing(2),
    alignItems: 'center',
    padding: theme.spacing(1.5),
    borderRadius: theme.shape.borderRadius,
    backgroundColor: theme.palette.background.paper,
    boxShadow: theme.shadows[1],
}));

const CoworkingDetailPage: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const [coworking, setCoworking] = useState<Coworking | null>(null);
    const [loading, setLoading] = useState(true);
    const [category, setCategory] = useState<Category | null>(null);
    const [location, setLocation] = useState<AppLocation | null>(null);
    const navigate = useNavigate();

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
                        }}
                    >
                        {coworking.Pictures.map((image, index) => (
                            <SwiperSlide key={index}>
                                <img
                                    src={`${API_URL}${typeof image === 'string' ? image : image.linkToPicture}`}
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
                            <Typography>
                                {location ?
                                    `${location.city}, ${location.street}, ${location.addres}` :
                                    'Не указано'
                                }
                            </Typography>
                        </DetailItem>

                        <DetailItem>
                            <Typography variant="subtitle1" sx={{ minWidth: 120, fontWeight: 500 }}>
                                Цена:
                            </Typography>
                            <Typography>
                                {coworking.price} рублей / час
                            </Typography>
                        </DetailItem>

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
                </Box>
            </Box>
        </Container>
    );
};

export default CoworkingDetailPage;