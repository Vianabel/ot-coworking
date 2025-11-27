import React, { useState, useCallback } from 'react';
import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Button,
    Typography,
    Box,
    Fade,
    IconButton,
    Divider,
    Alert,
    CircularProgress
} from '@mui/material';
import { Close, CloudUpload, Delete } from '@mui/icons-material';
import { addPicture } from '../api/picture';
import { Picture } from '../types/picture';
import { styled } from '@mui/material/styles';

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

const DropZone = styled(Box)(({ theme }) => ({
    border: '2px dashed',
    borderColor: theme.palette.primary.main,
    borderRadius: theme.shape.borderRadius,
    padding: theme.spacing(4),
    textAlign: 'center',
    cursor: 'pointer',
    marginBottom: theme.spacing(2),
    '&:hover': {
        borderColor: theme.palette.primary.dark,
        backgroundColor: theme.palette.action.hover,
    },
}));

const PreviewImage = styled('img')({
    maxWidth: '100%',
    maxHeight: '300px',
    marginTop: '16px',
    borderRadius: 8,
});

interface CoworkingPictureModalProps {
    open: boolean;
    coworkingId: number;
    onClose: () => void;
    onSuccess: (message: string, pictureData: Picture) => void;
    onError: (error: string) => void;
}

const CoworkingPictureModal: React.FC<CoworkingPictureModalProps> = ({
                                                                         open,
                                                                         coworkingId,
                                                                         onClose,
                                                                         onSuccess,
                                                                         onError
                                                                     }) => {
    const [file, setFile] = useState<File | null>(null);
    const [preview, setPreview] = useState<string | null>(null);
    const [isDragging, setIsDragging] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleDragEnter = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(true);
    }, []);

    const handleDragLeave = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
    }, []);

    const handleDragOver = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
    }, []);

    const handleDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);

        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            const droppedFile = e.dataTransfer.files[0];
            if (droppedFile.type.startsWith('image/')) {
                processFile(droppedFile);
            } else {
                setError('Пожалуйста, загрузите файл изображения');
            }
        }
    }, []);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            processFile(e.target.files[0]);
        }
    };

    const processFile = (file: File) => {
        if (!file.type.startsWith('image/')) {
            setError('Пожалуйста, загрузите файл изображения');
            return;
        }

        // Проверка размера файла (2 МБ)
        if (file.size > 2 * 1024 * 1024) {
            setError('Размер файла не должен превышать 2 МБ');
            return;
        }

        setFile(file);
        setError('');

        // Создаем preview из нового файла
        const reader = new FileReader();
        reader.onload = () => {
            setPreview(reader.result as string);
        };
        reader.readAsDataURL(file);
    };

    const handleRemoveFile = () => {
        setFile(null);
        setPreview(null);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!file) {
            setError('Пожалуйста, выберите изображение для загрузки');
            return;
        }

        setLoading(true);
        try {
            const newPicture = await addPicture(file, coworkingId);
            onSuccess('Изображение успешно добавлено!', newPicture);
            handleClose();
        } catch (err: any) {
            console.error('Upload error:', err);
            console.error('Error details:', err.response?.data);

            if (err.response?.data?.message === 'Coworking have 10 or above pictures') {
                setError('У коворкинга не может быть больше 10 изображений');
            } else if (err.response?.data?.message) {
                setError(err.response.data.message);
            } else {
                setError('Ошибка загрузки изображения, попробуйте ещё раз');
            }
            onError(err.response?.data?.message || 'Ошибка загрузки изображения');
        } finally {
            setLoading(false);
        }
    };

    const handleClose = () => {
        if (!loading) {
            setFile(null);
            setPreview(null);
            setError('');
            onClose();
        }
    };

    return (
        <Dialog
            open={open}
            onClose={handleClose}
            maxWidth="sm"
            fullWidth
            TransitionComponent={Fade}
            transitionDuration={400}
            PaperProps={{
                sx: {
                    borderRadius: 3,
                    boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
                    overflow: 'hidden'
                }
            }}
        >
            <DialogTitle sx={{
                backgroundColor: 'primary.main',
                color: 'white',
                py: 3,
                position: 'relative'
            }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    <CloudUpload sx={{ fontSize: 28 }} />
                    <Typography variant="h5" fontWeight={600}>
                        Добавить изображение
                    </Typography>
                </Box>
                <IconButton
                    aria-label="close"
                    onClick={handleClose}
                    disabled={loading}
                    sx={{
                        position: 'absolute',
                        right: 16,
                        top: 16,
                        color: 'white',
                        '&:hover': {
                            backgroundColor: 'rgba(255,255,255,0.1)'
                        }
                    }}
                >
                    <Close />
                </IconButton>
            </DialogTitle>

            <Divider />

            <DialogContent sx={{ py: 4 }}>
                <form onSubmit={handleSubmit} id="picture-form">
                    <DropZone
                        onDragEnter={handleDragEnter}
                        onDragLeave={handleDragLeave}
                        onDragOver={handleDragOver}
                        onDrop={handleDrop}
                        sx={{
                            backgroundColor: isDragging ? 'action.hover' : 'background.paper',
                        }}
                    >
                        <CloudUpload sx={{ fontSize: 48, color: 'primary.main', mb: 2 }} />
                        <Typography variant="h6" gutterBottom>
                            Перетащите изображение сюда
                        </Typography>
                        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                            или выберите файл на компьютере
                        </Typography>
                        <Typography variant="caption" color="text.secondary" sx={{ mb: 2, display: 'block' }}>
                            Максимальный размер файла: 2 МБ
                        </Typography>
                        <Button
                            component="label"
                            variant="contained"
                            startIcon={<CloudUpload />}
                            disabled={loading}
                        >
                            Выбрать изображение
                            <VisuallyHiddenInput
                                type="file"
                                accept="image/*"
                                onChange={handleFileChange}
                            />
                        </Button>
                    </DropZone>

                    {preview && (
                        <Box sx={{ position: 'relative', display: 'inline-block', mt: 2, width: '100%', textAlign: 'center' }}>
                            <PreviewImage src={preview} alt="Preview" />
                            <IconButton
                                color="error"
                                onClick={handleRemoveFile}
                                disabled={loading}
                                sx={{
                                    position: 'absolute',
                                    top: 8,
                                    right: 8,
                                    backgroundColor: 'error.main',
                                    color: 'white',
                                    '&:hover': {
                                        backgroundColor: 'error.dark',
                                    },
                                }}
                            >
                                <Delete />
                            </IconButton>
                        </Box>
                    )}

                    {error && (
                        <Fade in={!!error}>
                            <Alert severity="error" sx={{ mt: 2, borderRadius: 2 }}>
                                {error}
                            </Alert>
                        </Fade>
                    )}
                </form>
            </DialogContent>

            <DialogActions sx={{ px: 4, py: 3, gap: 2 }}>
                <Button
                    onClick={handleClose}
                    disabled={loading}
                    variant="outlined"
                    sx={{
                        borderRadius: 2,
                        px: 4,
                        textTransform: 'none',
                        fontWeight: 600
                    }}
                >
                    Отмена
                </Button>
                <Button
                    type="submit"
                    form="picture-form"
                    disabled={loading || !file}
                    variant="contained"
                    startIcon={loading ? <CircularProgress size={20} /> : <CloudUpload />}
                    sx={{
                        borderRadius: 2,
                        px: 4,
                        textTransform: 'none',
                        fontWeight: 600,
                        minWidth: 140
                    }}
                >
                    {loading ? 'Загрузка...' : 'Добавить'}
                </Button>
            </DialogActions>
        </Dialog>
    );
};

export default CoworkingPictureModal;