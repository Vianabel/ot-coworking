import React, { useState, useCallback } from 'react';
import {
    Container,
    Button,
    Typography,
    Paper,
    Box,
    IconButton
} from '@mui/material';
import { useParams, useNavigate } from 'react-router-dom';
import { addPicture } from '../../api/picture';
import { CreatePictureDto } from '../../types/picture';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import DeleteIcon from '@mui/icons-material/Delete';
import { styled } from '@mui/material/styles';

interface RouteParams {
    coworkingId: string;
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
    const { coworkingId } = useParams<RouteParams>();
    const navigate = useNavigate();
    const [file, setFile] = useState<File | null>(null);
    const [preview, setPreview] = useState<string | null>(null);
    const [isDragging, setIsDragging] = useState(false);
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
                setError('Please upload an image file');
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
            setError('Please upload an image file');
            return;
        }

        setFile(file);
        setError('');

        // Create preview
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
            setError('Please select an image to upload');
            return;
        }

        // Проверяем, что coworkingId определён
        if (!coworkingId) {
            setError('Coworking id is missing');
            return;
        }

        try {
            const formData = new FormData();
            formData.append('image', file);
            formData.append('coworkingId', String(Number(coworkingId)));

            // Используем Array.from вместо оператора spread
            console.log(Array.from(formData.entries()));

            await addPicture(file, Number(coworkingId));
            navigate('/admin/coworkings');
        } catch (err) {
            console.error('Upload error:', err);
            setError('Failed to upload image.');
        }
    };



    return (
        <Container maxWidth="sm" sx={{ mt: 4 }}>
            <Paper sx={{ p: 4 }}>
                <Typography variant="h5" gutterBottom>
                    Add Coworking Picture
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
                            Drag & drop an image here, or click to select
                        </Typography>
                        <Button
                            component="label"
                            variant="contained"
                            startIcon={<CloudUploadIcon />}
                        >
                            Select Image
                            <VisuallyHiddenInput
                                type="file"
                                accept="image/*"
                                onChange={handleFileChange}
                            />
                        </Button>
                    </DropZone>

                    {preview && (
                        <Box sx={{ position: 'relative', display: 'inline-block' }}>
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

                    <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 3 }}>
                        <Button
                            variant="outlined"
                            onClick={() => navigate(`/admin/coworkings`)}
                            sx={{ mr: 2 }}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            variant="contained"
                            disabled={!file}
                        >
                            Upload Image
                        </Button>
                    </Box>
                </form>
            </Paper>
        </Container>
    );
};

export default AdminCoworkingPictureForm;