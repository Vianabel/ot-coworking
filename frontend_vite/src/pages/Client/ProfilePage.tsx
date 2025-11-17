import React, { useEffect, useState, ChangeEvent } from 'react';
import {
    Container,
    Typography,
    TextField,
    Button,
    Box,
    Alert,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions
} from '@mui/material';
import { getProfile, editProfile } from '../../api/profile';
import { submitPassword } from '../../api/profile';
import { Profile } from '../../types/profile';
import { useNavigate } from 'react-router-dom';

const ProfilePage: React.FC = () => {
    const [profile, setProfile] = useState<Profile | null>(null);
    const [originalProfile, setOriginalProfile] = useState<Profile | null>(null); // Сохраняем исходные данные
    const [loading, setLoading] = useState<boolean>(true);
    const [saving, setSaving] = useState<boolean>(false);
    const [error, setError] = useState<string>('');
    const [success, setSuccess] = useState<string>('');
    const [passwordDialogOpen, setPasswordDialogOpen] = useState<boolean>(false);
    const [password, setPassword] = useState<string>('');
    const [passwordError, setPasswordError] = useState<string>('');
    const [checkingPassword, setCheckingPassword] = useState<boolean>(false);
    const navigate = useNavigate();

    const loadProfile = async () => {
        setLoading(true);
        setError('');
        try {
            const res = await getProfile();
            setProfile(res);
            setOriginalProfile(res); // Сохраняем исходные данные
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

    // Проверяем, изменился ли email
    const isEmailChanged = () => {
        return profile?.email !== originalProfile?.email;
    };

    const handleSave = async () => {
        if (!profile) return;

        // Если email изменился, показываем диалог ввода пароля
        if (isEmailChanged()) {
            setPasswordDialogOpen(true);
            return;
        }

        // Если email не менялся, просто сохраняем
        await saveProfile();
    };

    const handlePasswordConfirm = async () => {
        if (!profile || !password) {
            setPasswordError('Введите пароль');
            return;
        }

        setCheckingPassword(true);
        setPasswordError('');

        try {
            // Проверяем пароль
            const isValid = await submitPassword(password);

            if (isValid) {
                // Если пароль верный, сохраняем профиль
                setPasswordDialogOpen(false);
                setPassword('');
                await saveProfile();
            } else {
                setPasswordError('Неверный пароль');
            }
        } catch (err: any) {
            console.error('Ошибка проверки пароля', err);
            setPasswordError('Ошибка проверки пароля');
        } finally {
            setCheckingPassword(false);
        }
    };

    const saveProfile = async () => {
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
            setOriginalProfile(updated); // Обновляем исходные данные
            setSuccess('Профиль успешно обновлён.');
        } catch (err: any) {
            console.error('Ошибка при обновлении профиля', err);
            setError(err?.response?.data?.message || 'Ошибка при обновлении профиля.');
        } finally {
            setSaving(false);
        }
    };

    const handlePasswordDialogClose = () => {
        setPasswordDialogOpen(false);
        setPassword('');
        setPasswordError('');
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
                    helperText={isEmailChanged() ? "Для изменения email потребуется подтверждение пароля" : ""}
                />

                <Button variant="contained" color="primary" onClick={handleSave} disabled={saving}>
                    {saving ? 'Сохранение...' : 'Сохранить изменения'}
                </Button>
                <Button variant="contained" color="inherit" onClick={handleBack}>
                    Вернуться назад
                </Button>
            </Box>

            {/* Диалог ввода пароля */}
            <Dialog open={passwordDialogOpen} onClose={handlePasswordDialogClose}>
                <DialogTitle>Подтверждение смены email</DialogTitle>
                <DialogContent>
                    <Typography variant="body2" sx={{ mb: 2 }}>
                        Для изменения email адреса необходимо подтвердить ваш пароль
                    </Typography>
                    <TextField
                        autoFocus
                        label="Пароль"
                        type="password"
                        fullWidth
                        variant="outlined"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        error={!!passwordError}
                        helperText={passwordError}
                        onKeyPress={(e) => {
                            if (e.key === 'Enter') {
                                handlePasswordConfirm();
                            }
                        }}
                    />
                </DialogContent>
                <DialogActions>
                    <Button onClick={handlePasswordDialogClose} disabled={checkingPassword}>
                        Отмена
                    </Button>
                    <Button
                        onClick={handlePasswordConfirm}
                        disabled={checkingPassword || !password}
                        variant="contained"
                    >
                        {checkingPassword ? 'Проверка...' : 'Подтвердить'}
                    </Button>
                </DialogActions>
            </Dialog>
        </Container>
    );
};

export default ProfilePage;