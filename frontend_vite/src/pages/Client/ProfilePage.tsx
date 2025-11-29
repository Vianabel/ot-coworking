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
    DialogActions,
    Fade,
    Zoom,
    Chip,
    Paper,
    CircularProgress,
    IconButton,
    Divider
} from '@mui/material';
import { getProfile, editProfile } from '../../api/profile';
import { submitPassword } from '../../api/profile';
import { Profile } from '../../types/profile';
import { useNavigate } from 'react-router-dom';
import { ArrowBack, Person, Save, Security } from '@mui/icons-material';

const ProfilePage: React.FC = () => {
    const [profile, setProfile] = useState<Profile | null>(null);
    const [originalProfile, setOriginalProfile] = useState<Profile | null>(null);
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
            setOriginalProfile(res);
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

    const isEmailChanged = () => {
        return profile?.email !== originalProfile?.email;
    };

    const handleSave = async () => {
        if (!profile) return;

        if (isEmailChanged()) {
            setPasswordDialogOpen(true);
            return;
        }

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
            const isValid = await submitPassword(password);

            if (isValid) {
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
            setOriginalProfile(updated);
            setSuccess('Профиль успешно обновлён!');
            setTimeout(() => setSuccess(''), 3000);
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

    const handleBack = () => {
        navigate('/coworkings');
    };

    if (loading) {
        return (
            <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
                <Box sx={{ display: 'flex', justifyContent: 'center', mt: 8 }}>
                    <Zoom in={true}>
                        <Box sx={{ textAlign: 'center' }}>
                            <CircularProgress size={60} thickness={4} />
                            <Typography variant="h6" sx={{ mt: 2, color: 'text.secondary' }}>
                                Загрузка профиля...
                            </Typography>
                        </Box>
                    </Zoom>
                </Box>
            </Container>
        );
    }

    if (!profile) {
        return (
            <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
                <Fade in={true}>
                    <Alert severity="error" sx={{ borderRadius: 2 }}>
                        Профиль не найден
                    </Alert>
                </Fade>
            </Container>
        );
    }

    return (
        <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
            {/* Заголовок */}
            <Fade in={true} timeout={800}>
                <Box sx={{ mb: 4 }}>
                    <Button
                        startIcon={<ArrowBack />}
                        onClick={handleBack}
                        variant="outlined"
                        sx={{
                            mb: 3,
                            borderRadius: 2,
                            textTransform: 'none',
                            fontWeight: 600
                        }}
                    >
                        Назад к коворкингам
                    </Button>

                    <Box sx={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: 2
                    }}>
                        <Box>
                            <Typography
                                variant="h3"
                                fontWeight={700}
                                sx={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 2,
                                    color: 'primary.main'
                                }}
                            >
                                <Person sx={{ fontSize: 40 }} />
                                Профиль пользователя
                            </Typography>
                            <Typography variant="h6" color="text.secondary" sx={{ mt: 1 }}>
                                Управление вашими персональными данными
                            </Typography>
                        </Box>
                    </Box>
                </Box>
            </Fade>

            {/* Уведомления */}
            <Box sx={{ mb: 3 }}>
                {error && (
                    <Fade in={!!error}>
                        <Alert severity="error" sx={{ borderRadius: 2 }}>
                            {error}
                        </Alert>
                    </Fade>
                )}
                {success && (
                    <Fade in={!!success}>
                        <Alert severity="success" sx={{ borderRadius: 2 }}>
                            {success}
                        </Alert>
                    </Fade>
                )}
            </Box>

            {/* Форма профиля */}
            <Zoom in={true}>
                <Paper
                    sx={{
                        p: 4,
                        borderRadius: 3,
                        boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
                        background: 'linear-gradient(135deg, #f5f7fa 0%, #ffffff 100%)'
                    }}
                >
                    <Box
                        component="form"
                        noValidate
                        autoComplete="off"
                        sx={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 3,
                        }}
                    >
                        <TextField
                            label="Имя"
                            name="name"
                            value={profile.name ?? ''}
                            onChange={handleChange}
                            fullWidth
                            sx={{
                                '& .MuiOutlinedInput-root': {
                                    borderRadius: 2,
                                }
                            }}
                        />
                        <TextField
                            label="Email"
                            name="email"
                            type="email"
                            value={profile.email ?? ''}
                            onChange={handleChange}
                            fullWidth
                            helperText={isEmailChanged() ? "Для изменения email потребуется подтверждение пароля" : ""}
                            sx={{
                                '& .MuiOutlinedInput-root': {
                                    borderRadius: 2,
                                }
                            }}
                        />

                        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                            <Button
                                variant="contained"
                                onClick={handleSave}
                                disabled={saving}
                                startIcon={saving ? <CircularProgress size={20} /> : <Save />}
                                sx={{
                                    borderRadius: 2,
                                    px: 4,
                                    textTransform: 'none',
                                    fontWeight: 600,
                                    minWidth: 200
                                }}
                            >
                                {saving ? 'Сохранение...' : 'Сохранить изменения'}
                            </Button>
                        </Box>
                    </Box>
                </Paper>
            </Zoom>

            {/* Диалог ввода пароля */}
            <Dialog
                open={passwordDialogOpen}
                onClose={handlePasswordDialogClose}
                TransitionComponent={Fade}
                PaperProps={{
                    sx: {
                        borderRadius: 3,
                        boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
                    }
                }}
            >
                <DialogTitle sx={{
                    backgroundColor: 'primary.main',
                    color: 'white',
                    py: 3
                }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                        <Security sx={{ fontSize: 28 }} />
                        <Typography variant="h5" fontWeight={600}>
                            Подтверждение смены email
                        </Typography>
                    </Box>
                </DialogTitle>

                <DialogContent sx={{ py: 4 }}>
                    <Typography variant="body2" sx={{ mb: 3 }}>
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
                        sx={{
                            '& .MuiOutlinedInput-root': {
                                borderRadius: 2,
                            }
                        }}
                    />
                </DialogContent>
                <DialogActions sx={{ px: 4, py: 3, gap: 2 }}>
                    <Button
                        onClick={handlePasswordDialogClose}
                        disabled={checkingPassword}
                        variant="outlined"
                        sx={{
                            borderRadius: 2,
                            textTransform: 'none',
                            fontWeight: 600
                        }}
                    >
                        Отмена
                    </Button>
                    <Button
                        onClick={handlePasswordConfirm}
                        disabled={checkingPassword || !password}
                        variant="contained"
                        sx={{
                            borderRadius: 2,
                            textTransform: 'none',
                            fontWeight: 600
                        }}
                    >
                        {checkingPassword ? 'Проверка...' : 'Подтвердить'}
                    </Button>
                </DialogActions>
            </Dialog>
        </Container>
    );
};

export default ProfilePage;