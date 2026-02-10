import React, { useState, useCallback, useRef, useMemo } from 'react';
import {
    Box,
    Button,
    Typography,
    IconButton,
    Paper,
    Chip,
    Alert,
    LinearProgress,
    styled,
} from '@mui/material';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import DeleteIcon from '@mui/icons-material/Delete';
import VideoLibraryIcon from '@mui/icons-material/VideoLibrary';
import PhotoLibraryIcon from '@mui/icons-material/PhotoLibrary';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import { FeedbackMedia } from '../types/feedback';

const VisuallyHiddenInput = styled('input')({
    clip: 'rect(0 0 0 0)',
    clipPath: 'inset(50%)',
    height: 1,
    overflow: 'hidden',
    position: 'absolute',
    bottom: 0,
    left: 0,
    whiteSpace: 'nowrap',
    width: 1,
});

const DropZone = styled(Paper)(({ theme }) => ({
    border: '2px dashed',
    borderColor: theme.palette.primary.main,
    borderRadius: theme.shape.borderRadius,
    padding: theme.spacing(3),
    textAlign: 'center',
    cursor: 'pointer',
    marginBottom: theme.spacing(2),
    transition: 'all 0.3s ease',
    '&:hover': {
        borderColor: theme.palette.primary.dark,
        backgroundColor: theme.palette.action.hover,
    },
}));

const MediaPreviewContainer = styled(Box)(({ theme }) => ({
    display: 'flex',
    flexWrap: 'wrap',
    gap: theme.spacing(2),
    marginTop: theme.spacing(2),
}));

const MediaPreviewItem = styled(Paper)(({ theme }) => ({
    position: 'relative',
    width: 120,
    height: 120,
    borderRadius: theme.shape.borderRadius,
    overflow: 'hidden',
    '&:hover .media-actions': {
        opacity: 1,
    },
}));

const MediaActions = styled(Box)(({ theme }) => ({
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0,
    transition: 'opacity 0.3s ease',
}));

interface FeedbackMediaUploaderProps {
    existingMedia?: FeedbackMedia[];
    onMediaChange: (photos: File[], video?: File, deletedMediaIds?: number[]) => void;
    maxPhotos?: number;
}

export const FeedbackMediaUploader: React.FC<FeedbackMediaUploaderProps> = ({
                                                                                existingMedia = [],
                                                                                onMediaChange,
                                                                                maxPhotos = 5,
                                                                            }) => {
    const [photos, setPhotos] = useState<File[]>([]);
    const [video, setVideo] = useState<File | null>(null);
    const [deletedMediaIds, setDeletedMediaIds] = useState<number[]>([]);
    const [errors, setErrors] = useState<string[]>([]);
    const [uploadProgress, setUploadProgress] = useState<number>(0);

    const photoInputRef = useRef<HTMLInputElement>(null);
    const videoInputRef = useRef<HTMLInputElement>(null);

    // Вычисляем существующие медиа, которые не помечены на удаление
    const activeExistingPhotos = useMemo(() =>
            existingMedia.filter(m =>
                m.mediaType === 'PHOTO' &&
                !deletedMediaIds.includes(m.id)
            ),
        [existingMedia, deletedMediaIds]
    );

    const activeExistingVideo = useMemo(() =>
            existingMedia.find(m =>
                m.mediaType === 'VIDEO' &&
                !deletedMediaIds.includes(m.id)
            ),
        [existingMedia, deletedMediaIds]
    );

    // Общее количество фото (существующие не удаленные + новые)
    const totalPhotos = activeExistingPhotos.length + photos.length;

    // Флаг, есть ли видео (существующее не удаленное или новое)
    const hasVideo = !!activeExistingVideo || !!video;

    const handlePhotoUpload = useCallback((files: FileList) => {
        const newPhotos = Array.from(files);

        // Проверяем общее количество фото
        if (totalPhotos + newPhotos.length > maxPhotos) {
            setErrors([`Максимум ${maxPhotos} фотографий можно загрузить. У вас уже ${totalPhotos} фото`]);
            return;
        }

        // Проверка размера файлов
        const oversizedPhotos = newPhotos.filter(file => file.size > 2 * 1024 * 1024);
        if (oversizedPhotos.length > 0) {
            setErrors(['Размер фотографий не должен превышать 2 МБ']);
            return;
        }

        // Проверка типа файлов
        const invalidPhotos = newPhotos.filter(file => !file.type.startsWith('image/'));
        if (invalidPhotos.length > 0) {
            setErrors(['Пожалуйста, загружайте только изображения']);
            return;
        }

        setPhotos(prev => [...prev, ...newPhotos]);
        setErrors([]);
        onMediaChange([...photos, ...newPhotos], video || undefined, deletedMediaIds);
    }, [photos, video, deletedMediaIds, maxPhotos, totalPhotos]);

    const handleVideoUpload = useCallback((file: File) => {
        // Проверяем, есть ли уже видео
        if (hasVideo) {
            setErrors(['Вы уже добавили видео. Удалите существующее видео, чтобы загрузить новое.']);
            return;
        }

        // Проверка размера видео
        if (file.size > 100 * 1024 * 1024) {
            setErrors(['Размер видео не должен превышать 100 МБ']);
            return;
        }

        // Проверка типа файла
        if (!file.type.startsWith('video/')) {
            setErrors(['Пожалуйста, загружайте только видео файлы']);
            return;
        }

        // Проверка длительности видео (предварительная)
        const videoElement = document.createElement('video');
        videoElement.preload = 'metadata';

        videoElement.onloadedmetadata = () => {
            if (videoElement.duration > 60) {
                setErrors(['Длительность видео не должна превышать 1 минуту']);
                return;
            }

            setVideo(file);
            setErrors([]);
            onMediaChange(photos, file, deletedMediaIds);
        };

        videoElement.src = URL.createObjectURL(file);
    }, [photos, deletedMediaIds, hasVideo]);

    const handleRemovePhoto = (index: number) => {
        setPhotos(prev => {
            const newPhotos = prev.filter((_, i) => i !== index);
            onMediaChange(newPhotos, video || undefined, deletedMediaIds);
            return newPhotos;
        });
    };

    const handleRemoveVideo = () => {
        setVideo(null);
        onMediaChange(photos, undefined, deletedMediaIds);
    };

    const handleRemoveExistingMedia = (mediaId: number) => {
        setDeletedMediaIds(prev => [...prev, mediaId]);
        onMediaChange(photos, video || undefined, [...deletedMediaIds, mediaId]);
    };

    // Функция для восстановления удаленного медиа
    const handleRestoreExistingMedia = (mediaId: number) => {
        setDeletedMediaIds(prev => prev.filter(id => id !== mediaId));
        onMediaChange(photos, video || undefined, deletedMediaIds.filter(id => id !== mediaId));
    };

    const handleDragOver = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
    }, []);

    const handleDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();

        const files = Array.from(e.dataTransfer.files);
        const imageFiles = files.filter(file => file.type.startsWith('image/'));
        const videoFiles = files.filter(file => file.type.startsWith('video/'));

        if (imageFiles.length > 0) {
            handlePhotoUpload(imageFiles as any);
        }

        if (videoFiles.length > 0 && videoFiles[0]) {
            handleVideoUpload(videoFiles[0]);
        }
    }, [handlePhotoUpload, handleVideoUpload]);

    return (
        <Box sx={{ mt: 3 }}>
            <Typography variant="subtitle1" gutterBottom sx={{ fontWeight: 600 }}>
                Медиа к отзыву
            </Typography>

            <Typography variant="body2" color="text.secondary" gutterBottom>
                Вы можете добавить до 5 фотографий (до 2 МБ каждая) и 1 видео (до 100 МБ, до 1 минуты)
            </Typography>

            <DropZone
                onDragOver={handleDragOver}
                onDrop={handleDrop}
            >
                <CloudUploadIcon sx={{ fontSize: 48, color: 'primary.main', mb: 2 }} />
                <Typography variant="body1" gutterBottom>
                    Перетащите файлы сюда или выберите вручную
                </Typography>

                <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center', mt: 2 }}>
                    <Button
                        variant="contained"
                        startIcon={<PhotoLibraryIcon />}
                        onClick={() => photoInputRef.current?.click()}
                        disabled={totalPhotos >= maxPhotos}
                    >
                        Добавить фото ({totalPhotos}/{maxPhotos})
                    </Button>

                    <Button
                        variant="contained"
                        startIcon={<VideoLibraryIcon />}
                        onClick={() => videoInputRef.current?.click()}
                        disabled={hasVideo}
                        color="secondary"
                    >
                        {hasVideo ? 'Видео загружено' : 'Добавить видео'}
                    </Button>
                </Box>

                <VisuallyHiddenInput
                    type="file"
                    ref={photoInputRef}
                    multiple
                    accept="image/*"
                    onChange={(e) => e.target.files && handlePhotoUpload(e.target.files)}
                />

                <VisuallyHiddenInput
                    type="file"
                    ref={videoInputRef}
                    accept="video/*"
                    onChange={(e) => e.target.files && e.target.files[0] && handleVideoUpload(e.target.files[0])}
                />
            </DropZone>

            {errors.length > 0 && (
                <Alert severity="error" sx={{ mt: 2 }}>
                    {errors.map((error, index) => (
                        <Typography key={index}>{error}</Typography>
                    ))}
                </Alert>
            )}

            {uploadProgress > 0 && uploadProgress < 100 && (
                <Box sx={{ mt: 2 }}>
                    <LinearProgress variant="determinate" value={uploadProgress} />
                    <Typography variant="caption" sx={{ mt: 1, display: 'block' }}>
                        Загрузка: {uploadProgress}%
                    </Typography>
                </Box>
            )}

            {/* Существующие медиа */}
            {existingMedia.length > 0 && (
                <Box sx={{ mt: 3 }}>
                    <Typography variant="subtitle2" gutterBottom>
                        Существующие медиа:
                    </Typography>
                    <MediaPreviewContainer>
                        {existingMedia.map(media => {
                            const isDeleted = deletedMediaIds.includes(media.id);
                            const isPhoto = media.mediaType === 'PHOTO';
                            const isVideo = media.mediaType === 'VIDEO';

                            return (
                                <MediaPreviewItem key={media.id}>
                                    {isPhoto ? (
                                        <img
                                            src={media.mediaUrl}
                                            alt="Предпросмотр"
                                            style={{
                                                width: '100%',
                                                height: '100%',
                                                objectFit: 'cover',
                                                opacity: isDeleted ? 0.5 : 1
                                            }}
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
                                                opacity: isDeleted ? 0.5 : 1
                                            }}
                                        >
                                            <PlayArrowIcon sx={{ fontSize: 40, color: 'white' }} />
                                        </Box>
                                    )}
                                    <MediaActions className="media-actions">
                                        {isDeleted ? (
                                            <IconButton
                                                size="small"
                                                onClick={() => handleRestoreExistingMedia(media.id)}
                                                sx={{ color: 'white' }}
                                            >
                                                <Typography variant="caption" sx={{ color: 'white' }}>
                                                    Восстановить
                                                </Typography>
                                            </IconButton>
                                        ) : (
                                            <IconButton
                                                size="small"
                                                onClick={() => handleRemoveExistingMedia(media.id)}
                                                sx={{ color: 'white' }}
                                            >
                                                <DeleteIcon />
                                            </IconButton>
                                        )}
                                    </MediaActions>
                                    {isDeleted ? (
                                        <Chip
                                            label="Удалено"
                                            size="small"
                                            color="error"
                                            sx={{ position: 'absolute', top: 8, right: 8 }}
                                        />
                                    ) : (
                                        <Chip
                                            label={isPhoto ? 'Фото' : 'Видео'}
                                            size="small"
                                            color={isPhoto ? "primary" : "secondary"}
                                            sx={{ position: 'absolute', top: 8, right: 8 }}
                                        />
                                    )}
                                </MediaPreviewItem>
                            );
                        })}
                    </MediaPreviewContainer>
                </Box>
            )}

            {/* Новые загруженные медиа */}
            {(photos.length > 0 || video) && (
                <Box sx={{ mt: 3 }}>
                    <Typography variant="subtitle2" gutterBottom>
                        Новые медиа для загрузки:
                    </Typography>
                    <MediaPreviewContainer>
                        {photos.map((photo, index) => (
                            <MediaPreviewItem key={index}>
                                <img
                                    src={URL.createObjectURL(photo)}
                                    alt={`Предпросмотр ${index + 1}`}
                                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                />
                                <MediaActions className="media-actions">
                                    <IconButton
                                        size="small"
                                        onClick={() => handleRemovePhoto(index)}
                                        sx={{ color: 'white' }}
                                    >
                                        <DeleteIcon />
                                    </IconButton>
                                </MediaActions>
                                <Chip
                                    label="Новое фото"
                                    size="small"
                                    color="primary"
                                    sx={{ position: 'absolute', top: 8, left: 8 }}
                                />
                            </MediaPreviewItem>
                        ))}

                        {video && (
                            <MediaPreviewItem>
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
                                <MediaActions className="media-actions">
                                    <IconButton
                                        size="small"
                                        onClick={handleRemoveVideo}
                                        sx={{ color: 'white' }}
                                    >
                                        <DeleteIcon />
                                    </IconButton>
                                </MediaActions>
                                <Chip
                                    label="Новое видео"
                                    size="small"
                                    color="secondary"
                                    sx={{ position: 'absolute', top: 8, left: 8 }}
                                />
                            </MediaPreviewItem>
                        )}
                    </MediaPreviewContainer>
                </Box>
            )}

            {/* Статистика */}
            <Box sx={{ mt: 2, display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                <Chip
                    label={`Фото: ${totalPhotos}/${maxPhotos}`}
                    color="primary"
                    variant="outlined"
                />
                <Chip
                    label={`Видео: ${hasVideo ? '1/1' : '0/1'}`}
                    color="secondary"
                    variant="outlined"
                />
            </Box>
        </Box>
    );
};