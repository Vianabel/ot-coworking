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

interface AdminCoworkingCardProps {
    coworking: Coworking;
    onDelete: (id: number) => void;
}

const AdminCoworkingCard: React.FC<AdminCoworkingCardProps> = ({ coworking, onDelete }) => {
    const navigate = useNavigate();
    const [pictures, setPictures] = useState<Picture[]>(coworking.Pictures || []);

    const handleEdit = () => {
        navigate(`/admin/coworkings/edit/${coworking.id}`);
    };

    const handleDelete = () => {
        if (window.confirm(`Are you sure you want to delete "${coworking.name}"?`)) {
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
        if (window.confirm("Are you sure you want to delete this picture?")) {
            deletePicture(pictureId)
                .then(() => {
                    setPictures(prev => prev.filter(pic => pic.id !== pictureId));
                })
                .catch(err => {
                    console.error("Failed to delete picture", err);
                });
        }
    };

    const mainImage =
        pictures && pictures.length > 0
            ? pictures[0].linkToPicture
            : 'https://via.placeholder.com/400x200?text=Coworking';

    return (
        <Card sx={{ mb: 4 }}>
            <CardMedia
                component="img"
                image={mainImage}
                alt={coworking.name}
                style={{
                    width: '300px',
                    height: '200px',
                    objectFit: 'fill',
                    display: 'block',
                    margin: '0 auto'
                }}
            />
            <CardContent>
                <Typography variant="h5">{coworking.name}</Typography>
                <Typography variant="body2">{coworking.description}</Typography>

                {/* Блок для отображения изображений */}
                <Typography variant="subtitle1" sx={{ mt: 2 }}>
                    Images:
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
                                    src={pic.linkToPicture}
                                    alt={`Pic ${pic.id}`}
                                    style={{ width: '80px', height: '80px', objectFit: 'cover' }}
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
                                    <Button
                                        size="small"
                                        variant="outlined"
                                        onClick={() => handleEditPicture(pic.id)}
                                        sx={{ minWidth: 'unset', padding: '2px' }}
                                    >
                                        Edit
                                    </Button>
                                    <Button
                                        size="small"
                                        variant="outlined"
                                        color="error"
                                        onClick={() => handleDeletePicture(pic.id)}
                                        sx={{ minWidth: 'unset', padding: '2px', mt: '2px' }}
                                    >
                                        Del
                                    </Button>
                                </div>
                            </div>
                        ))
                    ) : (
                        <Typography variant="body2">No images available.</Typography>
                    )}
                </div>
                <Button
                    size="small"
                    variant="outlined"
                    onClick={handleAddPicture}
                    sx={{ mt: 1 }}
                >
                    Add Image
                </Button>
            </CardContent>
            <CardActions>
                <Button size="small" color="primary" onClick={handleEdit}>
                    Edit
                </Button>
                <Button size="small" color="error" onClick={handleDelete}>
                    Delete
                </Button>
            </CardActions>
        </Card>
    );
};

export default AdminCoworkingCard;
