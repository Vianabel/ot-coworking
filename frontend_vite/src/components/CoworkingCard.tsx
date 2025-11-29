// CoworkingCard.tsx
import React, { useState } from 'react';
import {
    Card,
    CardActionArea,
    CardContent,
    CardMedia,
    Typography,
    Box,
    Fade,
    Chip,
    Rating, CircularProgress
} from '@mui/material';
import { Coworking } from '../types/coworking';
import { useNavigate } from 'react-router-dom';
import { Category } from "../types/category";
import { CompareButton } from "./CompareButton";
import FavoriteHeart from "../components/FavoriteHeart";
import {
    AccessTime,
    LocationOn,
    Star
} from '@mui/icons-material';

interface CoworkingCardProps {
    coworking: Coworking,
    isFavorite?: boolean,
    onFavoriteChange?: (isFavorite: boolean) => void,
}

const CoworkingCard: React.FC<CoworkingCardProps> = ({ coworking, isFavorite, onFavoriteChange }) => {
    const [category, setCategory] = useState<Category | null>(null);
    const [imageLoaded, setImageLoaded] = useState(false);
    const navigate = useNavigate();

    const handleClick = () => {
        navigate(`/coworkings/${coworking.id}`);
    };

    const imageUrl =
        coworking.Pictures && coworking.Pictures.length > 0
            ? `${coworking.Pictures[0].linkToPicture}`
            : '/Image-not-found.png';

    const opening = coworking.openingTime
        ? new Date(coworking.openingTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        : '';
    const closing = coworking.closingTime
        ? new Date(coworking.closingTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        : '';

    const shortDesc = coworking.description
        ? coworking.description.length > 80
            ? `${coworking.description.slice(0, 80)}...`
            : coworking.description
        : '';

    const rating = coworking.avgRating || 0;
    const ratingCount = coworking.ratingCount || 0;
    const hasRating = ratingCount > 0 && rating > 0;

    const handleImageLoad = () => {
        setImageLoaded(true);
    };

    return (
        <Fade in={true}>
            <Card
                sx={{
                    maxWidth: '100%',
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
                <CardActionArea onClick={handleClick} sx={{ flexGrow: 1 }}>
                    {/* Изображение */}
                    <Box sx={{ position: 'relative', height: 200, overflow: 'hidden' }}>
                        {!imageLoaded && (
                            <Box
                                sx={{
                                    position: 'absolute',
                                    top: 0,
                                    left: 0,
                                    right: 0,
                                    bottom: 0,
                                    backgroundColor: 'grey.200',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center'
                                }}
                            >
                                <CircularProgress size={40} />
                            </Box>
                        )}
                        <CardMedia
                            component="img"
                            height="200"
                            image={imageUrl}
                            alt={coworking.name}
                            onLoad={handleImageLoad}
                            sx={{
                                transition: 'transform 0.3s ease',
                                '&:hover': {
                                    transform: 'scale(1.05)'
                                }
                            }}
                        />

                        {/* Рейтинг поверх изображения */}
                        {hasRating && (
                            <Box
                                sx={{
                                    position: 'absolute',
                                    top: 12,
                                    left: 12,
                                    backgroundColor: 'rgba(255,255,255,0.95)',
                                    borderRadius: 2,
                                    px: 1.5,
                                    py: 0.5,
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 0.5,
                                    backdropFilter: 'blur(10px)'
                                }}
                            >
                                <Star sx={{ color: '#FFD700', fontSize: '1rem' }} />
                                <Typography variant="body2" fontWeight="bold" color="text.primary">
                                    {rating.toFixed(1)}
                                </Typography>
                            </Box>
                        )}

                        {/* Цена поверх изображения */}
                        <Box
                            sx={{
                                position: 'absolute',
                                bottom: 12,
                                right: 12,
                                backgroundColor: 'primary.main',
                                color: 'white',
                                borderRadius: 2,
                                px: 2,
                                py: 1
                            }}
                        >
                            <Typography variant="h6" fontWeight="bold">
                                {coworking.price.toLocaleString('ru-RU')} ₽
                            </Typography>
                            <Typography variant="caption" sx={{ opacity: 0.9 }}>
                                / час
                            </Typography>
                        </Box>
                    </Box>

                    <CardContent sx={{ p: 3, flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
                        {/* Заголовок */}
                        <Typography
                            gutterBottom
                            variant="h6"
                            component="div"
                            sx={{
                                fontWeight: 600,
                                lineHeight: 1.3,
                                mb: 2,
                                minHeight: '2.6em',
                                display: '-webkit-box',
                                WebkitLineClamp: 2,
                                WebkitBoxOrient: 'vertical',
                                overflow: 'hidden'
                            }}
                        >
                            {coworking.name}
                        </Typography>

                        {/* Описание */}
                        <Typography
                            variant="body2"
                            color="text.secondary"
                            sx={{
                                mb: 2,
                                flexGrow: 1,
                                display: '-webkit-box',
                                WebkitLineClamp: 3,
                                WebkitBoxOrient: 'vertical',
                                overflow: 'hidden'
                            }}
                        >
                            {shortDesc}
                        </Typography>

                        {/* Детали */}
                        <Box sx={{ mt: 'auto', space: 1 }}>
                            {/* Время работы */}
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                                <AccessTime sx={{ fontSize: 18, color: 'text.secondary' }} />
                                <Typography variant="body2" color="text.secondary">
                                    {opening} - {closing}
                                </Typography>
                            </Box>
                        </Box>
                    </CardContent>
                </CardActionArea>

                {/* Кнопки действий */}
                <Box
                    sx={{
                        p: 2,
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        borderTop: '1px solid',
                        borderColor: 'divider'
                    }}
                >
                    <CompareButton id={coworking.id} />
                    <FavoriteHeart
                        coworkingId={coworking.id}
                        isFavorite={isFavorite}
                        onFavoriteChange={onFavoriteChange}
                    />
                </Box>
            </Card>
        </Fade>
    );
};

export default CoworkingCard;