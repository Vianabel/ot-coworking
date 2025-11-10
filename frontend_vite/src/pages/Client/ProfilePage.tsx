import React, { useEffect, useState, ChangeEvent } from 'react';
import { Container, Typography, TextField, Button, Box, Alert } from '@mui/material';
import { getProfile, editProfile } from '../../api/profile';
import { Profile } from '../../types/profile';
import { useNavigate } from 'react-router-dom';

const ProfilePage: React.FC = () => {
    const [profile, setProfile] = useState<Profile | null>(null);
    const [loading, setLoading] = useState<boolean>(true);
    const [saving, setSaving] = useState<boolean>(false);
    const [error, setError] = useState<string>('');
    const [success, setSuccess] = useState<string>('');
    const navigate = useNavigate();

    const loadProfile = async () => {
        setLoading(true);
        setError('');
        try {
            const res = await getProfile();
            // Ожидаем, что API вернёт объект с полями name и email
            setProfile(res);
        } catch (err: any) {
            console.error('Ошибка при получении профиля', err);
            setError('Не удалось загрузить профиль.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadProfile();
    }, []);

    const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setProfile((prev) => (prev ? { ...prev, [name]: value } : prev));
    };

    const handleSave = async () => {
        if (!profile) return;
        setSaving(true);
        setError('');
        setSuccess('');
        try {
            const updated = await editProfile({
                name: profile.name,
                email: profile.email,
            });
            setProfile(updated);
            setSuccess('Профиль успешно обновлён.');
        } catch (err: any) {
            console.error('Ошибка при обновлении профиля', err);
            setError(err?.response?.data?.message || 'Ошибка при обновлении профиля.');
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <Container sx={{ mt: 4 }}>
                <Typography variant="h5" align="center">
                    Загрузка профиля...
                </Typography>
            </Container>
        );
    }

    if (!profile) {
        return (
            <Container sx={{ mt: 4 }}>
                <Typography variant="h5" align="center" color="error">
                    Профиль не найден.
                </Typography>
            </Container>
        );
    }

    const handleBack = () => {
        navigate('/coworkings');
    };

    return (
        <Container sx={{ mt: 4 }}>
            <Typography variant="h4" align="center" gutterBottom>
                Профиль
            </Typography>

            {error && (
                <Alert severity="error" sx={{ mb: 2 }}>
                    {error}
                </Alert>
            )}
            {success && (
                <Alert severity="success" sx={{ mb: 2 }}>
                    {success}
                </Alert>
            )}

            <Box
                component="form"
                noValidate
                autoComplete="off"
                sx={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 2,
                }}
            >
                <TextField
                    label="Имя"
                    name="name"
                    value={profile.name ?? ''}
                    onChange={handleChange}
                    fullWidth
                />
                <TextField
                    label="Email"
                    name="email"
                    value={profile.email ?? ''}
                    onChange={handleChange}
                    fullWidth
                />

                <Button variant="contained" color="primary" onClick={handleSave} disabled={saving}>
                    {saving ? 'Сохранение...' : 'Сохранить изменения'}
                </Button>
                <Button variant="contained" color="inherit" onClick={handleBack}>
                    Вернуться назад
                </Button>
            </Box>
        </Container>
    );
};

export default ProfilePage;
