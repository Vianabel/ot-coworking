import React, {useState} from 'react';
import { Card, CardActionArea, CardContent, CardMedia, Typography, Box } from '@mui/material';
import { Coworking } from '../types/coworking';
import { useNavigate } from 'react-router-dom';
import {Category} from "../types/category";
import {CompareButton} from "./CompareButton";
import FavoriteHeart from "../components/FavoriteHeart";

interface CoworkingCardProps {
    coworking: Coworking;
}

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3408';

const CoworkingCard: React.FC<CoworkingCardProps> = ({ coworking }) => {
    const [category, setCategory] = useState<Category | null>(null);
    const navigate = useNavigate();

    const handleClick = () => {
        navigate(`/coworkings/${coworking.id}`);
    };

    const imageUrl =
        coworking.Pictures && coworking.Pictures.length > 0
            ? `${API_URL}${coworking.Pictures[0].linkToPicture}`
            : 'https://via.placeholder.com/400x200?text=Coworking';

    const opening = coworking.openingTime
        ? new Date(coworking.openingTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        : '';
    const closing = coworking.closingTime
        ? new Date(coworking.closingTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        : '';

    const shortDesc = coworking.description
        ? coworking.description.length > 50
            ? `${coworking.description.slice(0, 50)}...`
            : coworking.description
        : '';

    return (
        <Card sx={{ maxWidth: 400, m: 2 }}>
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

                    <Box mt={2} display="flex" justifyContent="flex-end">
                        <Typography variant="h6" color="primary" fontWeight="bold">
                            {coworking.price.toLocaleString('ru-RU')} ₽ / час
                        </Typography>
                    </Box>
                </CardContent>
            </CardActionArea>
            <Box>
                <CompareButton id={coworking.id} />
                <FavoriteHeart
                    coworkingId={coworking.id}
                    onFavoriteChange={(isFavorite) => {
                        // Optional: Handle favorite changes if needed
                    }}
                />
            </Box>
        </Card>


    );
};

export default CoworkingCard;
