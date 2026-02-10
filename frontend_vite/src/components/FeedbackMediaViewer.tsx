import React, { useState } from 'react';
import {
    Box,
    IconButton,
    Dialog,
    DialogContent,
    DialogTitle,
    Typography,
    styled,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import NavigateBeforeIcon from '@mui/icons-material/NavigateBefore';
import NavigateNextIcon from '@mui/icons-material/NavigateNext';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Navigation, Pagination } from 'swiper/modules';
import 'swiper/css';
import 'swiper/css/navigation';
import 'swiper/css/pagination';
import { FeedbackMedia } from '../types/feedback';

const MediaThumbnail = styled(Box)(({ theme }) => ({
    position: 'relative',
    width: 100,
    height: 100,
    borderRadius: theme.shape.borderRadius,
    overflow: 'hidden',
    cursor: 'pointer',
    '&:hover': {
        transform: 'scale(1.05)',
        transition: 'transform 0.3s ease',
    },
}));

const MediaGrid = styled(Box)(({ theme }) => ({
    display: 'flex',
    flexWrap: 'wrap',
    gap: theme.spacing(1),
    marginTop: theme.spacing(1),
}));

const FullscreenDialog = styled(Dialog)(({ theme }) => ({
    '& .MuiDialog-paper': {
        maxWidth: '90vw',
        maxHeight: '90vh',
        width: '90vw',
        height: '90vh',
        margin: theme.spacing(2),
        borderRadius: typeof theme.shape.borderRadius === 'number'
            ? (theme.shape.borderRadius as number) * 2
            : 16,
    },
}));

interface FeedbackMediaViewerProps {
    media: FeedbackMedia[];
    maxDisplay?: number;
}

export const FeedbackMediaViewer: React.FC<FeedbackMediaViewerProps> = ({
                                                                            media,
                                                                            maxDisplay = 3,
                                                                        }) => {
    const [open, setOpen] = useState(false);
    const [selectedIndex, setSelectedIndex] = useState(0);

    if (!media || media.length === 0) return null;

    const photos = media.filter(m => m.mediaType === 'PHOTO');
    const videos = media.filter(m => m.mediaType === 'VIDEO');
    const allMedia = [...photos, ...videos];

    const handleThumbnailClick = (index: number) => {
        setSelectedIndex(index);
        setOpen(true);
    };

    const handlePrev = () => {
        setSelectedIndex(prev => (prev > 0 ? prev - 1 : allMedia.length - 1));
    };

    const handleNext = () => {
        setSelectedIndex(prev => (prev < allMedia.length - 1 ? prev + 1 : 0));
    };

    const displayedMedia = allMedia.slice(0, maxDisplay);
    const remainingCount = allMedia.length - maxDisplay;

    return (
        <>
            <MediaGrid>
                {displayedMedia.map((item, index) => (
                    <MediaThumbnail
                        key={item.id || index}
                        onClick={() => handleThumbnailClick(index)}
                    >
                        {item.mediaType === 'PHOTO' ? (
                            <img
                                src={item.mediaUrl}
                                alt={`Фото ${index + 1}`}
                                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            />
                        ) : (
                            <Box
                                sx={{
                                    width: '100%',
                                    height: '100%',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    backgroundColor: 'grey.900',
                                }}
                            >
                                <PlayArrowIcon sx={{ fontSize: 40, color: 'white' }} />
                            </Box>
                        )}
                        {item.mediaType === 'VIDEO' && (
                            <Box
                                sx={{
                                    position: 'absolute',
                                    bottom: 4,
                                    right: 4,
                                    backgroundColor: 'rgba(0, 0, 0, 0.7)',
                                    borderRadius: '4px',
                                    padding: '2px 6px',
                                }}
                            >
                                <Typography variant="caption" sx={{ color: 'white' }}>
                                    Видео
                                </Typography>
                            </Box>
                        )}
                    </MediaThumbnail>
                ))}

                {remainingCount > 0 && (
                    <MediaThumbnail
                        onClick={() => handleThumbnailClick(maxDisplay)}
                        sx={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            backgroundColor: 'primary.light',
                            color: 'primary.contrastText',
                        }}
                    >
                        <Typography variant="h6">+{remainingCount}</Typography>
                    </MediaThumbnail>
                )}
            </MediaGrid>

            <FullscreenDialog
                open={open}
                onClose={() => setOpen(false)}
                maxWidth={false}
            >
                <DialogTitle
                    sx={{
                        backgroundColor: 'grey.900',
                        color: 'white',
                        py: 2,
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                    }}
                >
                    <Typography variant="h6">
                        Медиа отзыва ({selectedIndex + 1}/{allMedia.length})
                    </Typography>
                    <IconButton onClick={() => setOpen(false)} sx={{ color: 'white' }}>
                        <CloseIcon />
                    </IconButton>
                </DialogTitle>

                <DialogContent
                    sx={{
                        p: 0,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: 'black',
                        position: 'relative',
                    }}
                >
                    <IconButton
                        onClick={handlePrev}
                        sx={{
                            position: 'absolute',
                            left: 16,
                            top: '50%',
                            transform: 'translateY(-50%)',
                            backgroundColor: 'rgba(255, 255, 255, 0.2)',
                            color: 'white',
                            '&:hover': { backgroundColor: 'rgba(255, 255, 255, 0.3)' },
                            zIndex: 10,
                        }}
                    >
                        <NavigateBeforeIcon />
                    </IconButton>

                    <Box sx={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center' }}>
                        {allMedia[selectedIndex]?.mediaType === 'PHOTO' ? (
                            <img
                                src={allMedia[selectedIndex].mediaUrl}
                                alt={`Фото ${selectedIndex + 1}`}
                                style={{
                                    maxWidth: '100%',
                                    maxHeight: '100%',
                                    objectFit: 'contain',
                                    margin: '0 auto',
                                    display: 'block',
                                }}
                            />
                        ) : (
                            <Box sx={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center' }}>
                                <video
                                    controls
                                    style={{
                                        maxWidth: '100%',
                                        maxHeight: '100%',
                                        margin: '0 auto',
                                        display: 'block',
                                    }}
                                    poster={allMedia[selectedIndex].thumbnailUrl}
                                >
                                    <source src={allMedia[selectedIndex].mediaUrl} type="video/mp4" />
                                    Ваш браузер не поддерживает видео.
                                </video>
                            </Box>
                        )}
                    </Box>

                    <IconButton
                        onClick={handleNext}
                        sx={{
                            position: 'absolute',
                            right: 16,
                            top: '50%',
                            transform: 'translateY(-50%)',
                            backgroundColor: 'rgba(255, 255, 255, 0.2)',
                            color: 'white',
                            '&:hover': { backgroundColor: 'rgba(255, 255, 255, 0.3)' },
                            zIndex: 10,
                        }}
                    >
                        <NavigateNextIcon />
                    </IconButton>
                </DialogContent>
            </FullscreenDialog>

            {/* Альтернативный вариант с Swiper */}
            {allMedia.length > 1 && (
                <Box sx={{ display: 'none' }}>
                    <Swiper
                        modules={[Navigation, Pagination]}
                        spaceBetween={10}
                        slidesPerView={1}
                        navigation
                        pagination={{ clickable: true }}
                        style={{
                            '--swiper-pagination-color': '#1976d2',
                            '--swiper-navigation-color': '#1976d2',
                        } as React.CSSProperties & Record<string, string>}
                    >
                        {allMedia.map((item, index) => (
                            <SwiperSlide key={item.id || index}>
                                {item.mediaType === 'PHOTO' ? (
                                    <img
                                        src={item.mediaUrl}
                                        alt={`Слайд ${index + 1}`}
                                        style={{ width: '100%', height: '400px', objectFit: 'contain' }}
                                    />
                                ) : (
                                    <video
                                        controls
                                        style={{ width: '100%', height: '400px' }}
                                        poster={item.thumbnailUrl}
                                    >
                                        <source src={item.mediaUrl} type="video/mp4" />
                                    </video>
                                )}
                            </SwiperSlide>
                        ))}
                    </Swiper>
                </Box>
            )}
        </>
    );
};