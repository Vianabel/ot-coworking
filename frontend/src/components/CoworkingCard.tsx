import React from 'react';
import { Card, CardActionArea, CardContent, CardMedia, Typography, Box } from '@mui/material';
import { Coworking } from '../types/coworking';
import { useNavigate } from 'react-router-dom';

interface CoworkingCardProps {
    coworking: Coworking;
}

const CoworkingCard: React.FC<CoworkingCardProps> = ({ coworking }) => {
    const navigate = useNavigate();

    const handleClick = () => {
        navigate(`/coworkings/${coworking.id}`);
    };

    const imageUrl =
        coworking.Pictures && coworking.Pictures.length > 0
            ? coworking.Pictures[0].linkToPicture
            : 'https://via.placeholder.com/400x200?text=Coworking';


    return (
        <Card sx={{ maxWidth: 400, m: 2 }}>
            <CardActionArea onClick={handleClick}>
                <CardMedia component="img" height="200" image={imageUrl} alt={coworking.name} />
                <CardContent>
                    <Typography gutterBottom variant="h5" component="div">
                        {coworking.name}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                        {coworking.description}
                    </Typography>
                    <Box mt={1}>
                        <Typography variant="caption">Capacity: {coworking.capacity}</Typography>
                    </Box>
                </CardContent>
            </CardActionArea>
        </Card>
    );
};

export default CoworkingCard;
