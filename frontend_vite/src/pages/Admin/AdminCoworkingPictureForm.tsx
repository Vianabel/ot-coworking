import React, { useState, useCallback, useEffect } from 'react';
import {
    Container,
    Button,
    Typography,
    Paper,
    Box,
    IconButton
} from '@mui/material';
import { useParams, useNavigate } from 'react-router-dom';
import { addPicture, updatePicture, fetchPictureById } from '../../api/picture';
import { CreatePictureDto } from '../../types/picture';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import DeleteIcon from '@mui/icons-material/Delete';
import { styled } from '@mui/material/styles';

interface RouteParams {
    coworkingId: string;
    pictureId?: string;
    [key: string]: string | undefined;
}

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
});

const AdminCoworkingPictureForm: React.FC = () => {
    const { coworkingId, pictureId } = useParams<RouteParams>();
    const isEdit = Boolean(pictureId);
    const navigate = useNavigate();
    const [file, setFile] = useState<File | null>(null);
    const [preview, setPreview] = useState<string | null>(null);
    const [isDragging, setIsDragging] = useState(false);
    const [error, setError] = useState('');
    const [existingPictureUrl, setExistingPictureUrl] = useState<string | null>(null);

    useEffect(() => {
        if (isEdit && pictureId) {
            const loadExistingPicture = async () => {
                try {
                    const picture = await fetchPictureById(Number(pictureId));
                    // Сохраняем URL существующего изображения
                    setExistingPictureUrl(picture.linkToPicture);
                    // Для preview используем существующее изображение
                    setPreview(picture.linkToPicture);
                } catch (err) {
                    console.error('Failed to load picture:', err);
                    setError('Не удалось загрузить существующее изображение');
                }
            };
            loadExistingPicture();
        }
    }, [isEdit, pictureId]);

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
        // Если мы в режиме редактирования, возвращаем preview к существующему изображению
        if (isEdit && existingPictureUrl) {
            setPreview(existingPictureUrl);
        } else {
            setPreview(null);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        // В режиме редактирования можно отправить форму без нового файла
        if (!file && !isEdit) {
            setError('Пожалуйста, выберите изображение для загрузки');
            return;
        }

        if (!coworkingId) {
            setError('Отсутствует ID коворкинга');
            return;
        }

        try {
            if (isEdit && pictureId) {
                // В режиме редактирования: если есть новый файл - обновляем, иначе просто обновляем данные
                if (file) {
                    await updatePicture(Number(pictureId), file, Number(coworkingId));
                }
                // Если файла нет, но мы в режиме редактирования - возможно, нужно обновить только coworkingId
                // В текущей реализации бэкенда требуется файл для обновления
            } else {
                // Создание нового изображения - файл обязателен
                if (file) {
                    await addPicture(file, Number(coworkingId));
                }
            }
            navigate(`/admin/coworkings`);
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
        }
    };

    const handleCancel = () => {
        navigate(`/admin/coworkings`);
    };

    return (
        <Container maxWidth="sm" sx={{ mt: 4 }}>
            <Paper sx={{ p: 4 }}>
                <Typography variant="h5" gutterBottom>
                    {isEdit ? 'Изменить изображение коворкинга' : 'Добавить изображение коворкинга'}
                </Typography>
                <form onSubmit={handleSubmit}>
                    <DropZone
                        onDragEnter={handleDragEnter}
                        onDragLeave={handleDragLeave}
                        onDragOver={handleDragOver}
                        onDrop={handleDrop}
                        sx={{
                            backgroundColor: isDragging ? 'action.hover' : 'background.paper',
                        }}
                    >
                        <CloudUploadIcon fontSize="large" color="primary" />
                        <Typography variant="body1" gutterBottom>
                            Перетащите изображение в эту область или выберите файл
                        </Typography>
                        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                            Максимальный размер файла: 2 МБ
                        </Typography>
                        <Button
                            component="label"
                            variant="contained"
                            startIcon={<CloudUploadIcon />}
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
                        <Box sx={{ position: 'relative', display: 'inline-block', mt: 2 }}>
                            <PreviewImage src={preview} alt="Preview" />
                            <IconButton
                                color="error"
                                onClick={handleRemoveFile}
                                sx={{
                                    position: 'absolute',
                                    top: 8,
                                    right: 8,
                                    backgroundColor: 'background.paper',
                                    '&:hover': {
                                        backgroundColor: 'action.hover',
                                    },
                                }}
                            >
                                <DeleteIcon />
                            </IconButton>
                        </Box>
                    )}

                    {error && (
                        <Typography color="error" sx={{ mt: 2 }}>
                            {error}
                        </Typography>
                    )}

                    <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 3, gap: 2 }}>
                        <Button
                            variant="outlined"
                            onClick={handleCancel}
                        >
                            Отмена
                        </Button>
                        <Button
                            type="submit"
                            variant="contained"
                            disabled={!file && !isEdit} // В режиме редактирования можно отправить без нового файла
                        >
                            {isEdit ? 'Обновить' : 'Добавить'}
                        </Button>
                    </Box>
                </form>
            </Paper>
        </Container>
    );
};

export default AdminCoworkingPictureForm;