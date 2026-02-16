import React, {useState} from 'react';
import {
    Card,
    CardContent,
    CardMedia,
    Typography,
    IconButton,
    Box,
    Chip,
    Fade,
    Button,
    Tooltip,
    Alert
} from '@mui/material';
import {
    Edit,
    Delete,
    WorkspacePremium,
    PhotoCamera,
    ContentCopy,
    RateReview
} from '@mui/icons-material';
import {Coworking, Picture} from '../types/coworking';
import {useNavigate} from 'react-router-dom';
import {deletePicture} from "../api/picture";
import ConfirmDeleteDialog from './ConfirmDeleteDialog';
import {copyCoworking} from "../api/coworking";
import LocationSelectDialog from "../components/LocationSelectDialog";
import CoworkingPictureModal from './CoworkingPictureModal';
import { CoworkingPicturesUploader } from '../components/CoworkingPicturesUploader';

interface AdminCoworkingCardProps {
    coworking: Coworking;
    onDelete: () => void;
    onEdit: () => void;
}

const AdminCoworkingCard: React.FC<AdminCoworkingCardProps> = ({coworking, onDelete, onEdit}) => {
    const navigate = useNavigate();
    const [pictures, setPictures] = useState<Picture[]>(coworking.Pictures || []);
    const [success, setSuccess] = useState('');

    const [copyDialogOpen, setCopyDialogOpen] = useState(false);
    const [copying, setCopying] = useState(false);

    const [deletePictureDialogOpen, setDeletePictureDialogOpen] = useState(false);
    const [pictureToDelete, setPictureToDelete] = useState<number | null>(null);

    const [pictureModalOpen, setPictureModalOpen] = useState(false);
    const [error, setError] = useState('');
    const [uploaderOpen, setUploaderOpen] = useState(false);

    const handleOpenUploader = () => setUploaderOpen(true);

    const handleUploadSuccess = (newPictures: Picture[]) => {
        setPictures(prev => [...prev, ...newPictures]);
        setSuccess('Изображения успешно добавлены!');
        setTimeout(() => setSuccess(''), 3000);
    };

    const handlePictureModalClose = () => {
        setPictureModalOpen(false);
        setError('');
    };

    const handlePictureSuccess = (message: string, pictureData: Picture) => {
        setSuccess(message);
        setPictures(prev => [pictureData, ...prev]);
        setTimeout(() => setSuccess(""), 3000);
    };

    const handleDeletePicture = (pictureId: number) => {
        setPictureToDelete(pictureId);
        setDeletePictureDialogOpen(true);
    };

    const handlePictureDeleteDialogClose = (confirm: boolean) => {
        setDeletePictureDialogOpen(false);
        if (confirm && pictureToDelete !== null) {
            deletePicture(pictureToDelete)
                .then(() => {
                    setPictures(prev => prev.filter(pic => pic.id !== pictureToDelete));
                    setSuccess('Изображение успешно удалено!');
                    setTimeout(() => setSuccess(""), 3000);
                })
                .catch(err => {
                    console.error("Ошибка удаления изображения", err);
                    setError('Ошибка удаления изображения');
                });
        }
        setPictureToDelete(null);
    };

    const handleCopy = () => {
        setCopyDialogOpen(true);
    };

    const handleCopyConfirm = async (locationId: number) => {
        setCopying(true);
        try {
            const copiedCoworking = await copyCoworking(coworking.id, locationId);
            navigate(`/admin/coworkings/edit/${copiedCoworking.id}`);
        } catch (error: any) {
            console.error('Ошибка копирования:', error);
            const errorMessage = error.response?.data?.message || 'Ошибка копирования коворкинга';
            setError(errorMessage);
        } finally {
            setCopying(false);
            setCopyDialogOpen(false);
        }
    };

    const handleCopyDialogClose = () => {
        setCopyDialogOpen(false);
    };

    const handleFeedbacks = () => {
        navigate(`/admin/coworkings/feedback/${coworking.id}`);
    };

    const handleFacilities = () => {
        navigate(`/admin/coworkings/${coworking.id}/facilities`);
    };

    const mainImage = pictures.length > 0
        ? `${pictures[0].linkToPicture}`
        : '/Image-not-found.png';

    const shortDesc = coworking.description
        ? coworking.description.length > 100
            ? `${coworking.description.slice(0, 100)}...`
            : coworking.description
        : 'Нет описания';

    return (
        <>
            <Fade in={true}>
                <div
                    style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: '0px',
                        justifyContent: 'center',
                    }}
                >
                    <Card
                        sx={{
                            flex: '0 1 calc(95.333% - 1px)',
                            display: 'flex',
                            flexDirection: 'column',
                            borderRadius: 3,
                            boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
                            transition: 'all 0.3s ease',
                            overflow: 'visible',
                            '&:hover': {
                                transform: 'translateY(-8px)',
                                boxShadow: '0 12px 40px rgba(0,0,0,0.15)',
                            },
                        }}
                    >
                        <CardMedia
                            component="img"
                            image={mainImage}
                            alt={coworking.name}
                            sx={{
                                height: 200,
                                objectFit: 'cover'
                            }}
                        />
                        <CardContent sx={{ p: 3, flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
                            {/* Уведомления */}
                            {(success || error) && (
                                <Box sx={{ mb: 2 }}>
                                    {success && (
                                        <Fade in={!!success}>
                                            <Alert severity="success" sx={{ borderRadius: 2 }}>
                                                {success}
                                            </Alert>
                                        </Fade>
                                    )}
                                    {error && (
                                        <Fade in={!!error}>
                                            <Alert severity="error" sx={{ borderRadius: 2 }}>
                                                {error}
                                            </Alert>
                                        </Fade>
                                    )}
                                </Box>
                            )}

                            {/* Заголовок */}
                            <Box sx={{ display: 'flex', alignItems: 'flex-start', mb: 2, gap: 2 }}>
                                <Box
                                    sx={{
                                        backgroundColor: 'primary.main',
                                        borderRadius: 2,
                                        p: 1.5,
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center'
                                    }}
                                >
                                    <WorkspacePremium sx={{ fontSize: 28, color: 'white' }} />
                                </Box>

                                <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                                    <Typography
                                        variant="h6"
                                        fontWeight={600}
                                        sx={{
                                            wordBreak: 'break-word',
                                            lineHeight: 1.3
                                        }}
                                    >
                                        {coworking.name}
                                    </Typography>
                                    <Box sx={{ display: 'flex', gap: 1, mt: 1, flexWrap: 'wrap' }}>
                                        <Chip
                                            label={`ID: ${coworking.id}`}
                                            size="small"
                                            variant="outlined"
                                        />
                                        <Chip
                                            label={`${coworking.price} ₽`}
                                            size="small"
                                            color="primary"
                                        />
                                        <Chip
                                            label={`Вместимость: ${coworking.capacity}`}
                                            size="small"
                                            variant="outlined"
                                        />
                                    </Box>
                                </Box>
                            </Box>

                            {/* Описание */}
                            <Typography
                                variant="body2"
                                color="text.secondary"
                                sx={{ mb: 2, flexGrow: 1 }}
                            >
                                {shortDesc}
                            </Typography>

                            {/* Изображения */}
                            <Box sx={{ mb: 2 }}>
                                <Typography variant="subtitle2" fontWeight={600} sx={{ mb: 1 }}>
                                    Изображения ({pictures.length})
                                </Typography>
                                <Box sx={{
                                    display: 'flex',
                                    gap: 1,
                                    flexWrap: 'wrap',
                                    maxHeight: pictures.length > 4 ? 150 : 'auto',
                                    overflowY: pictures.length > 4 ? 'auto' : 'visible'
                                }}>
                                    {pictures.length > 0 ? (
                                        pictures.map((pic) => (
                                            <Box
                                                key={pic.id}
                                                sx={{
                                                    position: 'relative',
                                                    border: '1px solid',
                                                    borderColor: 'divider',
                                                    borderRadius: 1,
                                                    overflow: 'hidden',
                                                    width: 60,
                                                    height: 60,
                                                    flexShrink: 0
                                                }}
                                            >
                                                <img
                                                    src={`${pic.linkToPicture}`}
                                                    alt={`Pic ${pic.id}`}
                                                    style={{
                                                        width: '100%',
                                                        height: '100%',
                                                        objectFit: 'cover'
                                                    }}
                                                />
                                                <IconButton
                                                    size="small"
                                                    onClick={() => handleDeletePicture(pic.id)}
                                                    sx={{
                                                        position: 'absolute',
                                                        top: 0,
                                                        right: 0,
                                                        backgroundColor: 'error.main',
                                                        color: 'white',
                                                        borderRadius: 0,
                                                        width: 20,
                                                        height: 20,
                                                        '&:hover': {
                                                            backgroundColor: 'error.dark'
                                                        }
                                                    }}
                                                >
                                                    <Delete sx={{ fontSize: 14 }} />
                                                </IconButton>
                                            </Box>
                                        ))
                                    ) : (
                                        <Typography variant="body2" color="text.secondary">
                                            Нет изображений
                                        </Typography>
                                    )}
                                </Box>
                                <Button
                                    size="small"
                                    startIcon={<PhotoCamera />}
                                    onClick={handleOpenUploader}
                                    sx={{ mt: 1 }}
                                    fullWidth
                                    variant="outlined"
                                >
                                    Добавить изображение
                                </Button>
                            </Box>

                            {/* Кнопки действий */}
                            <Box sx={{
                                display: 'flex',
                                gap: 1,
                                flexWrap: 'wrap',
                                justifyContent: 'space-between'
                            }}>
                                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                                    <Tooltip title="Редактировать">
                                        <IconButton
                                            onClick={onEdit}
                                            size="small"
                                            sx={{
                                                backgroundColor: 'primary.light',
                                                color: 'white',
                                                '&:hover': {
                                                    backgroundColor: 'primary.main',
                                                },
                                                transition: 'all 0.2s ease'
                                            }}
                                        >
                                            <Edit fontSize="small" />
                                        </IconButton>
                                    </Tooltip>

                                    <Tooltip title="Копировать">
                                        <IconButton
                                            onClick={handleCopy}
                                            size="small"
                                            disabled={copying}
                                            sx={{
                                                backgroundColor: 'secondary.light',
                                                color: 'white',
                                                '&:hover': {
                                                    backgroundColor: 'secondary.main',
                                                },
                                                transition: 'all 0.2s ease'
                                            }}
                                        >
                                            <ContentCopy fontSize="small" />
                                        </IconButton>
                                    </Tooltip>

                                    <Tooltip title="Оборудование">
                                        <IconButton
                                            onClick={handleFacilities}
                                            size="small"
                                            sx={{
                                                backgroundColor: 'info.light',
                                                color: 'white',
                                                '&:hover': {
                                                    backgroundColor: 'info.main',
                                                },
                                                transition: 'all 0.2s ease'
                                            }}
                                        >
                                            <WorkspacePremium fontSize="small" />
                                        </IconButton>
                                    </Tooltip>

                                    <Tooltip title="Отзывы">
                                        <IconButton
                                            onClick={handleFeedbacks}
                                            size="small"
                                            sx={{
                                                backgroundColor: 'warning.light',
                                                color: 'white',
                                                '&:hover': {
                                                    backgroundColor: 'warning.main',
                                                },
                                                transition: 'all 0.2s ease'
                                            }}
                                        >
                                            <RateReview fontSize="small" />
                                        </IconButton>
                                    </Tooltip>
                                </Box>

                                <Box sx={{ display: 'flex', gap: 1 }}>
                                    <Tooltip title="Удалить">
                                        <IconButton
                                            onClick={onDelete}
                                            size="small"
                                            sx={{
                                                backgroundColor: 'error.light',
                                                color: 'white',
                                                '&:hover': {
                                                    backgroundColor: 'error.main',
                                                },
                                                transition: 'all 0.2s ease'
                                            }}
                                        >
                                            <Delete fontSize="small" />
                                        </IconButton>
                                    </Tooltip>
                                </Box>
                            </Box>
                        </CardContent>
                    </Card>
                    </div>
            </Fade>

            {/* Модальное окно добавления изображения */}
            <CoworkingPicturesUploader
                open={uploaderOpen}
                coworkingId={coworking.id}
                onClose={() => setUploaderOpen(false)}
                onSuccess={handleUploadSuccess}
                onError={setError}
                currentCount={pictures.length}
                maxPhotos={10}
            />

            <LocationSelectDialog
                open={copyDialogOpen}
                onClose={handleCopyDialogClose}
                onConfirm={handleCopyConfirm}
            />

            <ConfirmDeleteDialog
                open={deletePictureDialogOpen}
                itemName="это изображение"
                onClose={handlePictureDeleteDialogClose}
            />
        </>
);
};

export default AdminCoworkingCard;