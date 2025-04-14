import React, { useEffect, useState } from 'react';
import { Container, TextField, Button, Typography, Paper } from '@mui/material';
import { useParams, useNavigate } from 'react-router-dom';
import { addPicture, updatePicture, fetchPicturesByCoworkingId } from '../../api/picture';
import { CreatePictureDto, UpdatePictureDto } from '../../types/picture';

interface RouteParams {
    coworkingId: string;
    id?: string;
    [key: string]: string | undefined;
}


const AdminCoworkingPictureForm: React.FC = () => {
    const { coworkingId, id } = useParams<RouteParams>();
    const isEdit = Boolean(id);
    const navigate = useNavigate();

    const [formData, setFormData] = useState<CreatePictureDto>({
        linkToPicture: '',
        coworkingId: Number(coworkingId),
    });
    const [loading, setLoading] = useState(isEdit);
    const [error, setError] = useState('');

    useEffect(() => {
        if (isEdit && id) {
            const loadPicture = async () => {
                try {
                    // Получаем список изображений для данного коворкинга и ищем по id
                    const pictures = await fetchPicturesByCoworkingId(Number(coworkingId));
                    const picture = pictures.find((p) => p.id === Number(id));
                    if (picture) {
                        setFormData({
                            linkToPicture: picture.linkToPicture,
                            coworkingId: picture.coworkingId,
                        });
                    } else {
                        setError('Picture not found');
                    }
                } catch (err) {
                    console.error(err);
                    setError('Failed to load picture details.');
                } finally {
                    setLoading(false);
                }
            };
            loadPicture();
        }
    }, [isEdit, id, coworkingId]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            if (isEdit && id) {
                const dto: UpdatePictureDto = { ...formData };
                await updatePicture(Number(id), dto);
            } else {
                const dto: CreatePictureDto = { ...formData };
                await addPicture(dto);
            }
            navigate(`/admin/coworkings`);
        } catch (err) {
            console.error(err);
            setError('Failed to save picture.');
        }
    };

    return (
        <Container maxWidth="sm" sx={{ mt: 4 }}>
            <Paper sx={{ p: 4 }}>
                <Typography variant="h5" gutterBottom>
                    {isEdit ? 'Edit Coworking Picture' : 'Add Coworking Picture'}
                </Typography>
                {loading ? (
                    <Typography>Loading...</Typography>
                ) : (
                    <form onSubmit={handleSubmit}>
                        <TextField
                            label="Picture URL"
                            name="linkToPicture"
                            value={formData.linkToPicture}
                            onChange={handleChange}
                            fullWidth
                            margin="normal"
                            required
                        />
                        {error && (
                            <Typography color="error" sx={{ mt: 2 }}>
                                {error}
                            </Typography>
                        )}
                        <Button type="submit" variant="contained" fullWidth sx={{ mt: 3 }}>
                            {isEdit ? 'Update Picture' : 'Add Picture'}
                        </Button>
                    </form>
                )}
            </Paper>
        </Container>
    );
};

export default AdminCoworkingPictureForm;
