import React, { useState, useEffect } from 'react';
import { IconButton } from '@mui/material';
import { Favorite, FavoriteBorder } from '@mui/icons-material';
import { checkIsFavorite, addFavorite, removeFavoriteById } from '../api/favorite';
import { useAuth } from '../auth/AuthContext';

interface FavoriteHeartProps {
    coworkingId: number;
    size?: 'small' | 'medium' | 'large';
    onFavoriteChange?: (isFavorite: boolean) => void;
}

const FavoriteHeart: React.FC<FavoriteHeartProps> = ({
                                                         coworkingId,
                                                         size = 'medium',
                                                         onFavoriteChange
                                                     }) => {
    const [isFavorite, setIsFavorite] = useState(false);
    const [loading, setLoading] = useState(false);
    const { isAuthenticated } = useAuth();

    useEffect(() => {
        if (isAuthenticated) {
            loadFavoriteStatus();
        }
    }, [coworkingId, isAuthenticated]);

    const loadFavoriteStatus = async () => {
        try {
            const { isFavorite: favoriteStatus } = await checkIsFavorite(coworkingId);
            setIsFavorite(favoriteStatus);
        } catch (error) {
            console.error('Error checking favorite status:', error);
        }
    };

    const handleFavoriteToggle = async () => {
        if (!isAuthenticated) {
            // Optionally redirect to login or show message
            return;
        }

        setLoading(true);
        try {
            if (isFavorite) {
                await removeFavoriteById(coworkingId);
                setIsFavorite(false);
                onFavoriteChange?.(false);
            } else {
                await addFavorite({ coworkingId });
                setIsFavorite(true);
                onFavoriteChange?.(true);
            }
        } catch (error) {
            console.error('Error toggling favorite:', error);
        } finally {
            setLoading(false);
        }
    };

    if (!isAuthenticated) {
        return null; // Or you can show a disabled heart
    }

    return (
        <IconButton
            onClick={handleFavoriteToggle}
            disabled={loading}
            color="error"
            size={size}
        >
            {isFavorite ? <Favorite /> : <FavoriteBorder />}
        </IconButton>
    );
};

export default FavoriteHeart;