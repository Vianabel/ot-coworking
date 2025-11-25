import React, { useState } from 'react';
import {
    Card,
    CardContent,
    CardMedia,
    Typography,
    CardActions,
    Button,
} from '@mui/material';
import { Coworking, Picture } from '../types/coworking';
import { useNavigate } from 'react-router-dom';
import { deletePicture } from "../api/picture";
import ConfirmDeleteDialog from './ConfirmDeleteDialog';
import {copyCoworking} from "../api/coworking";
import LocationSelectDialog from "../components/LocationSelectDialog";

interface AdminCoworkingCardProps {
    coworking: Coworking;
    onDelete: (id: number) => void;
}

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3408';

const AdminCoworkingCard: React.FC<AdminCoworkingCardProps> = ({ coworking, onDelete }) => {
    const navigate = useNavigate();
    const [pictures, setPictures] = useState<Picture[]>(coworking.Pictures || []);

    const [copyDialogOpen, setCopyDialogOpen] = useState(false);
    const [copying, setCopying] = useState(false);

    const [deleteCoworkingDialogOpen, setDeleteCoworkingDialogOpen] = useState(false);

    const [deletePictureDialogOpen, setDeletePictureDialogOpen] = useState(false);
    const [pictureToDelete, setPictureToDelete] = useState<number | null>(null);

    const handleEdit = () => {
        navigate(`/admin/coworkings/edit/${coworking.id}`);
    };

    const handleDelete = () => {
        setDeleteCoworkingDialogOpen(true);
    };

    const handleCoworkingDeleteDialogClose = (confirm: boolean) => {
        setDeleteCoworkingDialogOpen(false);
        if (confirm) {
            onDelete(coworking.id);
        }
    };

    const handleAddPicture = () => {
        navigate(`/admin/coworkings/${coworking.id}/pictures/add`);
    };

    const handleEditPicture = (pictureId: number) => {
        navigate(`/admin/coworkings/${coworking.id}/pictures/edit/${pictureId}`);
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
                })
                .catch(err => {
                    console.error("Ошибка удаления изображения", err);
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
            // Перенаправляем на страницу редактирования нового коворкинга
            navigate(`/admin/coworkings/edit/${copiedCoworking.id}`);
        } catch (error: any) {
            console.error('Ошибка копирования:', error);
            const errorMessage = error.response?.data?.message || 'Ошибка копирования коворкинга';
            alert(errorMessage);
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

    const mainImage = pictures.length > 0
        ? `${pictures[0].linkToPicture}`
        : '/Image-not-found.png';

    const shortDesc = coworking.description
        ? coworking.description.length > 50
            ? `${coworking.description.slice(0, 50)}...`
            : coworking.description
        : '';

    return (
        <>
            <Card sx={{ mb: 4 }}>
                <CardMedia
                    component="img"
                    image={mainImage}
                    alt={coworking.name}
                    style={{
                        width: '200px',
                        height: '200px',
                        objectFit: 'fill',
                        display: 'block',
                        margin: '0 auto'
                    }}
                />
                <CardContent>
                    <Typography variant="h5">{coworking.name}</Typography>
                    <Typography variant="body2">{shortDesc}</Typography>

                    <Typography variant="subtitle1" sx={{ mt: 2 }}>
                        Изображения:
                    </Typography>
                    <div
                        style={{
                            display: 'flex',
                            gap: '8px',
                            flexWrap: 'wrap',
                            marginTop: '8px',
                        }}
                    >
                        {pictures && pictures.length > 0 ? (
                            pictures.map((pic) => (
                                <div
                                    key={pic.id}
                                    style={{
                                        position: 'relative',
                                        border: '1px solid #ccc',
                                        padding: '4px',
                                    }}
                                >
                                    <img
                                        src={`${pic.linkToPicture}`}
                                        alt={`Pic ${pic.id}`}
                                        style={{ width: '80px', height: '80px' }}
                                    />
                                    <div
                                        style={{
                                            position: 'absolute',
                                            top: 0,
                                            right: 0,
                                            display: 'flex',
                                            flexDirection: 'column',
                                        }}
                                    >
                                        {/*<Button*/}
                                        {/*    size="small"*/}
                                        {/*    variant="outlined"*/}
                                        {/*    onClick={() => handleEditPicture(pic.id)}*/}
                                        {/*    sx={{ minWidth: 'unset', padding: '2px' }}*/}
                                        {/*>*/}
                                        {/*    Изменить*/}
                                        {/*</Button>*/}
                                        <Button
                                            size="small"
                                            variant="contained"
                                            color="error"
                                            onClick={() => handleDeletePicture(pic.id)}
                                            sx={{ minWidth: 'unset', padding: '2px', mt: '2px' }}
                                        >
                                            Удалить
                                        </Button>
                                    </div>
                                </div>
                            ))
                        ) : (
                            <Typography variant="body2">Изображения не найдены.</Typography>
                        )}
                    </div>
                    <Button
                        size="small"
                        variant="outlined"
                        onClick={handleAddPicture}
                        sx={{ mt: 1 }}
                    >
                        Добавить изображение
                    </Button>
                </CardContent>
                <CardActions>
                    <Button size="small" color="primary" onClick={handleEdit}>
                        Изменить
                    </Button>

                    <Button
                        size="small"
                        color="secondary"
                        onClick={handleCopy}
                        disabled={copying}
                    >
                        {copying ? 'Копирование...' : 'Копировать'}
                    </Button>


                    <Button size="small" color="inherit" onClick={() => navigate(`/admin/coworkings/${coworking.id}/facilities`)}>
                        Оборудование
                    </Button>

                    <Button size="small" color="primary" onClick={handleFeedbacks}>
                        Отзывы
                    </Button>

                    <Button size="small" color="error" onClick={handleDelete}>
                        Удалить
                    </Button>
                </CardActions>
            </Card>

            <LocationSelectDialog
                open={copyDialogOpen}
                onClose={handleCopyDialogClose}
                onConfirm={handleCopyConfirm}
            />

            <ConfirmDeleteDialog
                open={deleteCoworkingDialogOpen}
                itemName={coworking.name}
                onClose={handleCoworkingDeleteDialogClose}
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
