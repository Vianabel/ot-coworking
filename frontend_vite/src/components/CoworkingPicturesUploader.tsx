import React, { useState, useCallback, useRef } from 'react';
import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Button,
    Typography,
    Box,
    IconButton,
    Paper,
    Alert,
    CircularProgress,
    LinearProgress,
    styled,
} from '@mui/material';
import { Close, CloudUpload, Delete } from '@mui/icons-material';
import { addPictures } from '../api/picture';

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

const PreviewContainer = styled(Box)(({ theme }) => ({
    display: 'flex',
    flexWrap: 'wrap',
    gap: theme.spacing(2),
    marginTop: theme.spacing(2),
}));

const PreviewItem = styled(Paper)(({ theme }) => ({
    position: 'relative',
    width: 120,
    height: 120,
    borderRadius: theme.shape.borderRadius,
    overflow: 'hidden',
    '&:hover .preview-actions': {
        opacity: 1,
    },
}));

const PreviewActions = styled(Box)(({ theme }) => ({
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

interface Props {
    open: boolean;
    coworkingId: number;
    onClose: () => void;
    onSuccess: (pictures: any[]) => void; // возвращаем добавленные картинки
    onError: (error: string) => void;
    maxPhotos?: number; // общий лимит на коворкинг (по умолчанию 10)
    currentCount?: number; // текущее количество загруженных фото
}

export const CoworkingPicturesUploader: React.FC<Props> = ({
                                                               open,
                                                               coworkingId,
                                                               onClose,
                                                               onSuccess,
                                                               onError,
                                                               maxPhotos = 10,
                                                               currentCount = 0,
                                                           }) => {
    const [files, setFiles] = useState<File[]>([]);
    const [previews, setPreviews] = useState<string[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [uploadProgress, setUploadProgress] = useState(0);
    const inputRef = useRef<HTMLInputElement>(null);

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (!e.target.files) return;
        const selectedFiles = Array.from(e.target.files);
        const remainingSlots = maxPhotos - currentCount;

        if (selectedFiles.length > remainingSlots) {
            setError(`Можно загрузить не более ${remainingSlots} изображений (уже ${currentCount} из ${maxPhotos})`);
            return;
        }

        // Валидация типов и размеров
        const invalid = selectedFiles.find(f => !f.type.startsWith('image/') || f.size > 2 * 1024 * 1024);
        if (invalid) {
            setError('Файлы должны быть изображениями до 2 МБ каждый');
            return;
        }

        setFiles(selectedFiles);
        setError(null);

        // Генерируем превью
        const newPreviews = selectedFiles.map(f => URL.createObjectURL(f));
        setPreviews(newPreviews);
    };

    const handleDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        const droppedFiles = Array.from(e.dataTransfer.files);
        const remainingSlots = maxPhotos - currentCount;

        if (droppedFiles.length > remainingSlots) {
            setError(`Можно загрузить не более ${remainingSlots} изображений (уже ${currentCount} из ${maxPhotos})`);
            return;
        }

        const validFiles = droppedFiles.filter(f => f.type.startsWith('image/') && f.size <= 2 * 1024 * 1024);
        if (validFiles.length !== droppedFiles.length) {
            setError('Все файлы должны быть изображениями до 2 МБ');
            return;
        }

        setFiles(validFiles);
        setError(null);

        const newPreviews = validFiles.map(f => URL.createObjectURL(f));
        setPreviews(newPreviews);
    }, [maxPhotos, currentCount]);

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
    };

    const handleRemoveFile = (index: number) => {
        URL.revokeObjectURL(previews[index]);
        setFiles(prev => prev.filter((_, i) => i !== index));
        setPreviews(prev => prev.filter((_, i) => i !== index));
    };

    const handleUpload = async () => {
        if (files.length === 0) {
            setError('Выберите файлы для загрузки');
            return;
        }

        setLoading(true);
        setUploadProgress(50); // условный прогресс

        try {
            const newPictures = await addPictures(files, coworkingId);
            onSuccess(newPictures);
            handleClose();
        } catch (err: any) {
            const msg = err.response?.data?.message || 'Ошибка загрузки';
            setError(msg);
            onError(msg);
        } finally {
            setLoading(false);
            setUploadProgress(0);
        }
    };

    const handleClose = () => {
        if (loading) return;
        // очищаем ObjectURL
        previews.forEach(p => URL.revokeObjectURL(p));
        setFiles([]);
        setPreviews([]);
        setError(null);
        onClose();
    };

    const remainingSlots = maxPhotos - currentCount;

    return (
        <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
            <DialogTitle sx={{ bgcolor: 'primary.main', color: 'white', py: 2 }}>
                <Box display="flex" alignItems="center" gap={2}>
                    <CloudUpload />
                    <Typography variant="h5">Загрузить изображения</Typography>
                </Box>
                <IconButton
                    onClick={handleClose}
                    sx={{ position: 'absolute', right: 16, top: 16, color: 'white' }}
                >
                    <Close />
                </IconButton>
            </DialogTitle>
            <DialogContent sx={{ py: 3 }}>
                <Box sx={{ height: 16 }} />
                <DropZone
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    onClick={() => inputRef.current?.click()}
                >
                    <CloudUpload sx={{ fontSize: 48, color: 'primary.main', mb: 2 }} />
                    <Typography gutterBottom>Перетащите изображения сюда или выберите вручную</Typography>
                    <Typography variant="body2" color="text.secondary" gutterBottom>
                        Уже загружено: {currentCount} из {maxPhotos}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                        Можно выбрать до {remainingSlots} изображений (макс. 2 МБ каждое)
                    </Typography>
                    <VisuallyHiddenInput
                        ref={inputRef}
                        type="file"
                        multiple
                        accept="image/*"
                        onChange={handleFileSelect}
                    />
                </DropZone>

                {previews.length > 0 && (
                    <PreviewContainer>
                        {previews.map((src, idx) => (
                            <PreviewItem key={idx}>
                                <img src={src} alt={`preview-${idx}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                <PreviewActions className="preview-actions">
                                    <IconButton size="small" onClick={() => handleRemoveFile(idx)} sx={{ color: 'white' }}>
                                        <Delete />
                                    </IconButton>
                                </PreviewActions>
                            </PreviewItem>
                        ))}
                    </PreviewContainer>
                )}

                {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
                {loading && <LinearProgress variant="determinate" value={uploadProgress} sx={{ mt: 2 }} />}
            </DialogContent>
            <DialogActions sx={{ p: 3 }}>
                <Button onClick={handleClose} variant="outlined" disabled={loading}>
                    Отмена
                </Button>
                <Button
                    onClick={handleUpload}
                    variant="contained"
                    disabled={files.length === 0 || loading}
                    startIcon={loading ? <CircularProgress size={20} /> : <CloudUpload />}
                >
                    {loading ? 'Загрузка...' : `Загрузить (${files.length})`}
                </Button>
            </DialogActions>
        </Dialog>
    );
};