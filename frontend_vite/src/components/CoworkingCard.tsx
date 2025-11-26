// CoworkingCard.tsx
import React, {useState} from 'react';
import {Card, CardActionArea, CardContent, CardMedia, Typography, Box} from '@mui/material';
import {Coworking} from '../types/coworking';
import {useNavigate} from 'react-router-dom';
import {Category} from "../types/category";
import {CompareButton} from "./CompareButton";
import FavoriteHeart from "../components/FavoriteHeart";
import StarIcon from '@mui/icons-material/Star';

interface CoworkingCardProps {
    coworking: Coworking,
    isFavorite?: boolean,
    onFavoriteChange?: (isFavorite: boolean) => void, // Добавляем пропс
}

const CoworkingCard: React.FC<CoworkingCardProps> = ({coworking, isFavorite, onFavoriteChange}) => {
    const [category, setCategory] = useState<Category | null>(null);
    const navigate = useNavigate();

    const handleClick = () => {
        navigate(`/coworkings/${coworking.id}`);
    };

    const imageUrl =
        coworking.Pictures && coworking.Pictures.length > 0
            ? `${coworking.Pictures[0].linkToPicture}`
            : 'https://via.placeholder.com/400x200?text=Coworking';

    const opening = coworking.openingTime
        ? new Date(coworking.openingTime).toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'})
        : '';
    const closing = coworking.closingTime
        ? new Date(coworking.closingTime).toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'})
        : '';

    const shortDesc = coworking.description
        ? coworking.description.length > 50
            ? `${coworking.description.slice(0, 50)}...`
            : coworking.description
        : '';

    const rating = coworking.avgRating || 0;
    const ratingCount = coworking.ratingCount || 0;

    const hasRating = ratingCount > 0 && rating > 0;

    return (
        <Card sx={{maxWidth: 400, m: 2}}>
            <CardActionArea onClick={handleClick}>
                <CardMedia
                    component="img"
                    height="200"
                    image={imageUrl}
                    alt={coworking.name}
                />
                <CardContent>
                    <Typography gutterBottom variant="h5" component="div">
                        {coworking.name}
                    </Typography>
                    <Box mb={1}>
                        <Typography variant="body2" color="text.secondary">
                            {shortDesc}
                        </Typography>
                    </Box>
                    <Typography variant="caption" color="text.secondary">
                        Часы работы: {opening} - {closing}
                    </Typography>

                    <Box mt={2} display="flex" justifyContent={hasRating ? "space-between" : "flex-end"}
                         alignItems="center">
                        {hasRating && (
                            <Box display="flex" alignItems="center" gap={0.5}>
                                <Box display="flex" alignItems="center" gap={0.5}>
                                    <Typography
                                        variant="h6"
                                        fontWeight="bold"
                                        sx={{color: 'primary.main'}}
                                    >
                                        {rating.toFixed(1)}
                                    </Typography>
                                    <StarIcon
                                        sx={{
                                            color: '#FFD700',
                                            fontSize: '1.2rem',
                                            filter: 'drop-shadow(0px 1px 1px rgba(0,0,0,0.2))'
                                        }}
                                    />
                                </Box>
                                <Typography
                                    variant="body2"
                                    color="text.secondary"
                                    sx={{ml: 0.5}}
                                >
                                    ({ratingCount})
                                </Typography>
                            </Box>
                        )}

                        {/* Цена */}
                        <Typography variant="h6" color="primary" fontWeight="bold">
                            {coworking.price.toLocaleString('ru-RU')} ₽ / час
                        </Typography>
                    </Box>
                </CardContent>
            </CardActionArea>
            <Box display="flex" justifyContent="space-between" alignItems="center" p={1}>
                <CompareButton id={coworking.id}/>
                <FavoriteHeart
                    coworkingId={coworking.id}
                    isFavorite={isFavorite}
                    onFavoriteChange={onFavoriteChange}
                />
            </Box>
        </Card>
    );
};

export default CoworkingCard;