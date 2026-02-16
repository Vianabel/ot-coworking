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
    Paper,
    CircularProgress,
} from '@mui/material';
import { getProfile, editProfile } from '../../api/profile';
import { submitPassword, forgotPassword } from '../../api/profile';
import { Profile } from '../../types/profile';
import { useNavigate } from 'react-router-dom';
import { ArrowBack, Person, Save, Security } from '@mui/icons-material';

import { Google, CheckCircle, Cancel } from '@mui/icons-material';
import { Divider, Chip, FormControlLabel, Checkbox, Link } from '@mui/material';
import { getGoogleCalendarStatus, setGoogleCalendarAutoAdd, disconnectGoogleCalendar } from '../../api/google-calendar';
import LockResetIcon from '@mui/icons-material/LockReset';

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

    const [calendarConnected, setCalendarConnected] = useState(false);
    const [calendarAutoAdd, setCalendarAutoAdd] = useState(false);
    const [loadingCalendar, setLoadingCalendar] = useState(false);
    const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
    const [resetLoading, setResetLoading] = useState(false);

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

    useEffect(() => {
        const fetchCalendarStatus = async () => {
            try {
                const { data } = await getGoogleCalendarStatus();
                setCalendarConnected(data.connected);
                setCalendarAutoAdd(data.autoAdd);
            } catch (error) {
                console.error('Ошибка загрузки статуса Google Календаря', error);
            }
        };
        if (profile) {
            fetchCalendarStatus();
        }
    }, [profile]);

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

    const handleResetPassword = async () => {
        setResetConfirmOpen(false);
        setResetLoading(true);
        setError('');
        setSuccess('');
        try {
            await forgotPassword(profile!.email);
            setSuccess('Ссылка для сброса пароля отправлена на ваш email');
        } catch (err: any) {
            setError(err.response?.data?.message || 'Ошибка при запросе сброса пароля');
        } finally {
            setResetLoading(false);
        }
    };

    const handleConnectCalendar = () => {
        const width = 600;
        const height = 700;
        const left = window.screenX + (window.innerWidth - width) / 2;
        const top = window.screenY + (window.innerHeight - height) / 2;
        const popup = window.open(
            `${import.meta.env.VITE_API_URL}/google-calendar/auth`,
            'googleCalendarAuth',
            `width=${width},height=${height},left=${left},top=${top}`
        );

        const messageHandler = (event: MessageEvent) => {
            if (event.data === 'google-calendar-connected') {
                window.removeEventListener('message', messageHandler);
                getGoogleCalendarStatus().then(({ data }) => {
                    setCalendarConnected(data.connected);
                    setCalendarAutoAdd(data.autoAdd);
                    setSuccess('Google Календарь успешно подключён!');
                });
            }
        };
        window.addEventListener('message', messageHandler);
    };

    const handleDisconnectCalendar = async () => {
        try {
            await disconnectGoogleCalendar();
            setCalendarConnected(false);
            setCalendarAutoAdd(false);
            setSuccess('Интеграция отключена');
        } catch {
            setError('Ошибка при отключении');
        }
    };

    const handleAutoAddChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const checked = e.target.checked;
        setCalendarAutoAdd(checked);
        try {
            await setGoogleCalendarAutoAdd(checked);
            setSuccess('Настройки синхронизации обновлены');
        } catch {
            setError('Не удалось изменить настройки');
            setCalendarAutoAdd(!checked);
        }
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

                        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center' }}>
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
                            <Button
                                variant="outlined"
                                color="error"
                                size="small"
                                onClick={() => setResetConfirmOpen(true)}
                                disabled={saving}
                                startIcon={<LockResetIcon />}
                                sx={{ borderRadius: 2 }}
                            >
                                Сбросить пароль
                            </Button>
                        </Box>
                    </Box>
                </Paper>
            </Zoom>

            <Divider sx={{ my: 4 }} />
            <Fade in={true} timeout={1000}>
                <Paper
                    sx={{
                        p: 4,
                        borderRadius: 3,
                        boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
                        background: 'linear-gradient(135deg, #f5f7fa 0%, #ffffff 100%)'
                    }}
                >
                    <Typography variant="h5" fontWeight={600} sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 3 }}>
                        <Google sx={{ color: '#4285F4' }} />
                        Google Календарь
                    </Typography>

                    {!calendarConnected ? (
                        <Box>
                            <Typography variant="body1" sx={{ mb: 2 }}>
                                Добавляйте бронирования автоматически в ваш Google Календарь.
                                Нажмите кнопку ниже, чтобы подключить аккаунт Google.
                            </Typography>
                            <Button
                                variant="contained"
                                startIcon={<Google />}
                                onClick={handleConnectCalendar}
                                sx={{
                                    borderRadius: 2,
                                    textTransform: 'none',
                                    fontWeight: 600,
                                    backgroundColor: '#4285F4',
                                    '&:hover': { backgroundColor: '#3367D6' }
                                }}
                            >
                                Подключить Google Календарь
                            </Button>
                        </Box>
                    ) : (
                        <Box>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2, flexWrap: 'wrap' }}>
                                <Chip
                                    icon={<CheckCircle />}
                                    label="Подключено"
                                    color="success"
                                    size="small"
                                    sx={{ borderRadius: 2 }}
                                />
                                <Button
                                    variant="outlined"
                                    color="inherit"
                                    size="small"
                                    startIcon={<Cancel />}
                                    onClick={handleDisconnectCalendar}
                                    sx={{
                                        borderRadius: 2,
                                        textTransform: 'none',
                                        borderColor: 'rgba(0,0,0,0.23)',
                                        color: 'text.secondary',
                                        '&:hover': {
                                            borderColor: 'error.main',
                                            color: 'error.main',
                                            backgroundColor: 'rgba(211,47,47,0.04)',
                                        },
                                    }}
                                >
                                    Отключить
                                </Button>
                            </Box>

                            <FormControlLabel
                                control={
                                    <Checkbox
                                        checked={calendarAutoAdd}
                                        onChange={handleAutoAddChange}
                                        color="primary"
                                    />
                                }
                                label="Автоматически добавлять события аренды в календарь"
                            />
                            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                                При подтверждении аренды событие будет создано в вашем основном календаре Google.
                            </Typography>
                        </Box>
                    )}
                </Paper>
            </Fade>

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
            <Dialog
                open={resetConfirmOpen}
                onClose={() => setResetConfirmOpen(false)}
                PaperProps={{ sx: { borderRadius: 3 } }}
            >
                <DialogTitle>Сброс пароля</DialogTitle>
                <DialogContent>
                    <Typography>
                        На ваш email <strong>{profile?.email}</strong> будет отправлена ссылка для сброса пароля. Продолжить?
                    </Typography>
                </DialogContent>
                <DialogActions sx={{ p: 3 }}>
                    <Button onClick={() => setResetConfirmOpen(false)} variant="outlined" sx={{ borderRadius: 2 }}>
                        Отмена
                    </Button>
                    <Button onClick={handleResetPassword} variant="contained" color={"error"} disabled={resetLoading} sx={{ borderRadius: 2 }}>
                        {resetLoading ? 'Отправка...' : 'Отправить'}
                    </Button>
                </DialogActions>
            </Dialog>
        </Container>
    );
};

export default ProfilePage;