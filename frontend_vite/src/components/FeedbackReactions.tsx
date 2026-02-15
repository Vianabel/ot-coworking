import { useState, useEffect } from 'react';
import {
    ThumbUp,
    ThumbUpOffAlt,
    ThumbDown,
    ThumbDownOffAlt
} from '@mui/icons-material';
import {
    IconButton,
    Typography,
    Box,
    Tooltip,
    Button
} from '@mui/material';
import { toggleLike, toggleDislike } from '../api/feedback';
import { useNavigate } from 'react-router-dom';

interface FeedbackReactionsProps {
    feedbackId: number;
    initialLikes: number;
    initialDislikes: number;
    initialUserReaction?: 'LIKE' | 'DISLIKE' | null;
    onReactionUpdate?: (
        feedbackId: number,
        reaction: 'LIKE' | 'DISLIKE' | null,
        likes: number,
        dislikes: number
    ) => void;
    isAuthenticated: boolean;
}

export const FeedbackReactions = ({
                                      feedbackId,
                                      initialLikes,
                                      initialDislikes,
                                      initialUserReaction = null,
                                      onReactionUpdate,
                                      isAuthenticated,
                                  }: FeedbackReactionsProps) => {
    const [likes, setLikes] = useState(initialLikes);
    const [dislikes, setDislikes] = useState(initialDislikes);
    const [userReaction, setUserReaction] = useState<'LIKE' | 'DISLIKE' | null>(initialUserReaction);
    const [error, setError] = useState<string | null>(null);
    const [showLoginPrompt, setShowLoginPrompt] = useState(false);
    const navigate = useNavigate();

    const [isProcessing, setIsProcessing] = useState(false);

    useEffect(() => {
        setLikes(initialLikes);
        setDislikes(initialDislikes);
        setUserReaction(initialUserReaction);
    }, [initialLikes, initialDislikes, initialUserReaction]);

    const handleUnauthenticatedClick = () => {
        setShowLoginPrompt(true);
        setTimeout(() => setShowLoginPrompt(false), 3000);
    };

    const handleReaction = async (reactionType: 'LIKE' | 'DISLIKE') => {
        if (!isAuthenticated) {
            handleUnauthenticatedClick();
            return;
        }

        if (isProcessing) return;

        setError(null);
        setIsProcessing(true);

        const prevUserReaction = userReaction;
        const prevLikes = likes;
        const prevDislikes = dislikes;

        let newUserReaction: 'LIKE' | 'DISLIKE' | null = null;
        let newLikes = likes;
        let newDislikes = dislikes;

        if (reactionType === 'LIKE') {
            if (userReaction === 'LIKE') {
                newUserReaction = null;
                newLikes = likes - 1;
            } else if (userReaction === 'DISLIKE') {
                newUserReaction = 'LIKE';
                newLikes = likes + 1;
                newDislikes = dislikes - 1;
            } else {
                newUserReaction = 'LIKE';
                newLikes = likes + 1;
            }
        } else {
            if (userReaction === 'DISLIKE') {
                newUserReaction = null;
                newDislikes = dislikes - 1;
            } else if (userReaction === 'LIKE') {
                newUserReaction = 'DISLIKE';
                newDislikes = dislikes + 1;
                newLikes = likes - 1;
            } else {
                newUserReaction = 'DISLIKE';
                newDislikes = dislikes + 1;
            }
        }

        setUserReaction(newUserReaction);
        setLikes(newLikes);
        setDislikes(newDislikes);

        if (onReactionUpdate) {
            onReactionUpdate(feedbackId, newUserReaction, newLikes, newDislikes);
        }

        try {
            if (reactionType === 'LIKE') {
                await toggleLike(feedbackId);
            } else {
                await toggleDislike(feedbackId);
            }
        } catch (error: any) {
            setUserReaction(prevUserReaction);
            setLikes(prevLikes);
            setDislikes(prevDislikes);

            if (onReactionUpdate) {
                onReactionUpdate(feedbackId, prevUserReaction, prevLikes, prevDislikes);
            }

            setError(error.response?.data?.message || 'Ошибка при обновлении реакции');
            console.error('Ошибка при обновлении реакции:', error);
        } finally {
            setIsProcessing(false);
        }
    };

    const handleLike = () => handleReaction('LIKE');
    const handleDislike = () => handleReaction('DISLIKE');

    const handleLoginRedirect = () => {
        navigate('/login', {
            state: { from: window.location.pathname }
        });
    };

    const getLikeButtonStyle = () => {
        if (!isAuthenticated) {
            return {
                bgcolor: 'action.disabledBackground',
                border: 'none',
                cursor: 'default',
                '&:hover': {
                    bgcolor: 'action.disabledBackground'
                }
            };
        }
        return userReaction === 'LIKE' ? {
            bgcolor: 'primary.50',
            border: '1px solid',
            borderColor: 'primary.main',
            '&:hover': {
                bgcolor: isProcessing ? 'primary.50' : 'primary.100'
            }
        } : {
            bgcolor: 'transparent',
            border: 'none',
            '&:hover': {
                bgcolor: isProcessing ? 'transparent' : 'action.hover'
            }
        };
    };

    const getDislikeButtonStyle = () => {
        if (!isAuthenticated) {
            return {
                bgcolor: 'action.disabledBackground',
                border: 'none',
                cursor: 'default',
                '&:hover': {
                    bgcolor: 'action.disabledBackground'
                }
            };
        }
        return userReaction === 'DISLIKE' ? {
            bgcolor: 'error.50',
            border: '1px solid',
            borderColor: 'error.main',
            '&:hover': {
                bgcolor: isProcessing ? 'error.50' : 'error.100'
            }
        } : {
            bgcolor: 'transparent',
            border: 'none',
            '&:hover': {
                bgcolor: isProcessing ? 'transparent' : 'action.hover'
            }
        };
    };

    const getLikeTooltipTitle = () => {
        if (!isAuthenticated) {
            return "Войдите, чтобы поставить лайк";
        }
        if (isProcessing) {
            return "Обработка...";
        }
        return userReaction === 'LIKE' ? "Убрать лайк" : "Поставить лайк";
    };

    const getDislikeTooltipTitle = () => {
        if (!isAuthenticated) {
            return "Войдите, чтобы поставить дизлайк";
        }
        if (isProcessing) {
            return "Обработка...";
        }
        return userReaction === 'DISLIKE' ? "Убрать дизлайк" : "Поставить дизлайк";
    };

    return (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, mt: 2 }}>
            {error && (
                <Typography
                    variant="caption"
                    color="error"
                    sx={{
                        whiteSpace: 'nowrap'
                    }}
                >
                    {error}
                </Typography>
            )}

            {showLoginPrompt && (
                <Box
                    sx={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 1,
                        p: 1,
                        borderRadius: 1,
                        bgcolor: 'warning.light',
                        color: 'warning.contrastText',
                    }}
                >
                    <Typography variant="caption">
                        Для оценки отзыва необходимо войти в систему
                    </Typography>
                    <Button
                        size="small"
                        variant="contained"
                        color="warning"
                        onClick={handleLoginRedirect}
                        sx={{ ml: 1 }}
                    >
                        Войти
                    </Button>
                </Box>
            )}

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                {/* Кнопка лайка */}
                <Tooltip title={getLikeTooltipTitle()}>
                    <Box sx={{
                        display: 'flex',
                        alignItems: 'center',
                        borderRadius: 20,
                        ...getLikeButtonStyle(),
                        transition: 'all 0.2s ease',
                        opacity: isProcessing ? 0.9 : 1
                    }}>
                        <IconButton
                            size="small"
                            onClick={isAuthenticated ? handleLike : handleUnauthenticatedClick}
                            sx={{
                                borderRadius: '20px 0 0 20px',
                                pl: 1.5,
                                pr: 1,
                                color: userReaction === 'LIKE' ? 'primary.main' : 'inherit',
                                '&:hover': {
                                    backgroundColor: isAuthenticated && !isProcessing
                                        ? (userReaction === 'LIKE' ? 'primary.100' : 'action.hover')
                                        : 'inherit'
                                },
                                opacity: isAuthenticated ? 1 : 0.7,
                                // Убираем стандартное поведение disabled
                                '&.Mui-disabled': {
                                    color: userReaction === 'LIKE' ? 'primary.main' : 'inherit',
                                    opacity: 1
                                }
                            }}
                            disabled={!isAuthenticated}
                        >
                            {userReaction === 'LIKE' ? (
                                <ThumbUp fontSize="small" />
                            ) : (
                                <ThumbUpOffAlt fontSize="small" />
                            )}
                        </IconButton>

                        <Typography
                            variant="body2"
                            sx={{
                                pr: 1.5,
                                pl: 0.5,
                                minWidth: '24px',
                                textAlign: 'center',
                                fontWeight: userReaction === 'LIKE' ? 600 : 400,
                                color: userReaction === 'LIKE' ? 'primary.main' : 'text.primary',
                                opacity: isAuthenticated ? 1 : 0.7
                            }}
                        >
                            {likes}
                        </Typography>
                    </Box>
                </Tooltip>

                {/* Кнопка дизлайка */}
                <Tooltip title={getDislikeTooltipTitle()}>
                    <Box sx={{
                        display: 'flex',
                        alignItems: 'center',
                        borderRadius: 20,
                        ...getDislikeButtonStyle(),
                        transition: 'all 0.2s ease',
                        opacity: isProcessing ? 0.9 : 1
                    }}>
                        <IconButton
                            size="small"
                            onClick={isAuthenticated ? handleDislike : handleUnauthenticatedClick}
                            sx={{
                                borderRadius: '20px 0 0 20px',
                                pl: 1.5,
                                pr: 1,
                                color: userReaction === 'DISLIKE' ? 'error.main' : 'inherit',
                                '&:hover': {
                                    backgroundColor: isAuthenticated && !isProcessing
                                        ? (userReaction === 'DISLIKE' ? 'error.100' : 'action.hover')
                                        : 'inherit'
                                },
                                opacity: isAuthenticated ? 1 : 0.7,
                                '&.Mui-disabled': {
                                    color: userReaction === 'DISLIKE' ? 'error.main' : 'inherit',
                                    opacity: 1
                                }
                            }}
                            disabled={!isAuthenticated}
                        >
                            {userReaction === 'DISLIKE' ? (
                                <ThumbDown fontSize="small" />
                            ) : (
                                <ThumbDownOffAlt fontSize="small" />
                            )}
                        </IconButton>

                        <Typography
                            variant="body2"
                            sx={{
                                pr: 1.5,
                                pl: 0.5,
                                minWidth: '24px',
                                textAlign: 'center',
                                fontWeight: userReaction === 'DISLIKE' ? 600 : 400,
                                color: userReaction === 'DISLIKE' ? 'error.main' : 'text.primary',
                                opacity: isAuthenticated ? 1 : 0.7
                            }}
                        >
                            {dislikes}
                        </Typography>
                    </Box>
                </Tooltip>
            </Box>
        </Box>
    );
};