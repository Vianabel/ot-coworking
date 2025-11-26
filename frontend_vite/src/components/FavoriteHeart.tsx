import React, { useState, useEffect } from 'react';
import { IconButton } from '@mui/material';
import { Favorite, FavoriteBorder } from '@mui/icons-material';
import { checkIsFavorite, addFavorite, removeFavoriteById } from '../api/favorite';
import { useAuth } from '../auth/AuthContext';

interface FavoriteHeartProps {
    coworkingId: number;
    size?: 'small' | 'medium' | 'large';
    onFavoriteChange?: (isFavorite: boolean) => void;
    isFavorite?: boolean;
}

const FavoriteHeart: React.FC<FavoriteHeartProps> = ({
                                                         coworkingId,
                                                         size = 'medium',
                                                         onFavoriteChange,
                                                         isFavorite: externalIsFavorite
                                                     }) => {
    const [internalIsFavorite, setIsFavorite] = useState(false);
    const [loading, setLoading] = useState(false);
    const { isAuthenticated } = useAuth();

    const isFavorite = externalIsFavorite !== undefined ? externalIsFavorite : internalIsFavorite;

    useEffect(() => {
        if (isAuthenticated && externalIsFavorite === undefined) {
            loadFavoriteStatus();
        }
    }, [coworkingId, isAuthenticated, externalIsFavorite]);

    const loadFavoriteStatus = async () => {
        try {
            const { isFavorite: favoriteStatus } = await checkIsFavorite(coworkingId);
            setIsFavorite(favoriteStatus);
        } catch (error) {
            console.error('Error checking favorite status:', error);
        }
    };

    const handleFavoriteToggle = async () => {
        if (!isAuthenticated) return;

        const oldValue = isFavorite;
        const newValue = !isFavorite;

        setIsFavorite(newValue);
        onFavoriteChange?.(newValue);

        setLoading(true);
        try {
            if (oldValue) {
                await removeFavoriteById(coworkingId);
            } else {
                await addFavorite({ coworkingId });
            }
        } catch (error) {
            console.error('Error toggling favorite:', error);
            setIsFavorite(oldValue);
            onFavoriteChange?.(oldValue);
        } finally {
            setLoading(false);
        }
    };

    if (!isAuthenticated) {
        return null;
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