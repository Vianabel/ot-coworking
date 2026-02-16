import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
    Button,
    TextField,
    Container,
    Typography,
    Box,
    Fade,
    Zoom,
    Paper,
    Alert,
    CircularProgress,
    Divider,
    Stack
} from '@mui/material';
import { useAuth } from '../../auth/AuthContext';
import {jwtDecode} from 'jwt-decode';
import GoogleIcon from '@mui/icons-material/Google';
import LoginIcon from '@mui/icons-material/Login';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import LockIcon from '@mui/icons-material/Lock';
import EmailIcon from '@mui/icons-material/Email';
import { Dialog, DialogTitle, DialogContent, DialogActions } from '@mui/material';
import { forgotPassword } from '../../api/profile';

interface DecodedToken {
    role?: string;
    roleId?: string;
    iat?: number;
    exp?: number;
}

export const LoginPage = () => {
    const [loginData, setLoginData] = useState({ email: '', password: '' });
    const { login, error, isLoading } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const { googleLogin } = useAuth();

    const [resetDialogOpen, setResetDialogOpen] = useState(false);
    const [resetEmail, setResetEmail] = useState('');
    const [resetLoading, setResetLoading] = useState(false);
    const [resetSuccess, setResetSuccess] = useState(false);
    const [resetError, setResetError] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);
        try {
            await login(loginData);
            const token = localStorage.getItem('accessToken');
            if (!token) throw new Error('No access token found');
            const decoded = jwtDecode<DecodedToken>(token);
            const userRole = decoded.role?.toLowerCase();

            const from = location.state?.from?.pathname;

            if (from) {
                navigate(from, { replace: true });
            } else {
                if (userRole === 'administrator') {
                    navigate('/admin/dashboard');
                } else {
                    navigate('/coworkings');
                }
            }
        } catch (err) {
            console.error('Login error:', err);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleForgotPassword = async () => {
        if (!resetEmail) {
            setResetError('Введите email');
            return;
        }
        setResetLoading(true);
        setResetError('');
        setResetSuccess(false);
        try {
            await forgotPassword(resetEmail);
            setResetSuccess(true);
        } catch (err: any) {
            setResetError(err.response?.data?.message || 'Ошибка при отправке');
        } finally {
            setResetLoading(false);
        }
    };

    const handleCloseResetDialog = () => {
        setResetDialogOpen(false);
        setResetEmail('');
        setResetError('');
        setResetSuccess(false);
    };

    const handleBack = () => {
        navigate('/coworkings');
    };

    return (
        <Container maxWidth="sm" sx={{ mt: 4, mb: 4 }}>
            {/* Кнопка назад */}
            <Fade in={true} timeout={800}>
                <Button
                    startIcon={<ArrowBackIcon />}
                    onClick={handleBack}
                    variant="outlined"
                    sx={{
                        mb: 3,
                        borderRadius: 2,
                        textTransform: 'none',
                        fontWeight: 600
                    }}
                >
                    На главную
                </Button>
            </Fade>

            {/* Основной контент */}
            <Fade in={true} timeout={1000}>
                <Box>
                    <Paper
                        sx={{
                            p: 4,
                            borderRadius: 3,
                            boxShadow: '0 8px 32px rgba(0,0,0,0.12)',
                            background: 'linear-gradient(135deg, #f8f9fa 0%, #ffffff 100%)'
                        }}
                    >
                        {/* Заголовок */}
                        <Zoom in={true} timeout={1200}>
                            <Box sx={{ textAlign: 'center', mb: 4 }}>
                                <Box
                                    sx={{
                                        backgroundColor: 'primary.main',
                                        borderRadius: '50%',
                                        width: 80,
                                        height: 80,
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        margin: '0 auto 16px',
                                        boxShadow: '0 4px 20px rgba(25, 118, 210, 0.3)'
                                    }}
                                >
                                    <LoginIcon sx={{ fontSize: 40, color: 'white' }} />
                                </Box>
                                <Typography variant="h3" fontWeight={700} color="primary.main" gutterBottom>
                                    Вход в аккаунт
                                </Typography>
                                <Typography variant="h6" color="text.secondary">
                                    Добро пожаловать обратно
                                </Typography>
                            </Box>
                        </Zoom>

                        {/* Уведомления об ошибках */}
                        {error && (
                            <Fade in={true}>
                                <Alert severity="error" sx={{ borderRadius: 2, mb: 3 }}>
                                    {error}
                                </Alert>
                            </Fade>
                        )}

                        {/* Форма */}
                        <form onSubmit={handleSubmit}>
                            <Stack spacing={3}>
                                {/* Поле email */}
                                <Zoom in={true} timeout={1400}>
                                    <TextField
                                        label="Email"
                                        variant="outlined"
                                        fullWidth
                                        value={loginData.email}
                                        onChange={(e) =>
                                            setLoginData({ ...loginData, email: e.target.value })
                                        }
                                        required
                                        InputProps={{
                                            startAdornment: (
                                                <EmailIcon sx={{ mr: 1, color: 'primary.main' }} />
                                            )
                                        }}
                                        sx={{
                                            '& .MuiOutlinedInput-root': {
                                                borderRadius: 2,
                                                fontSize: '1.1rem'
                                            }
                                        }}
                                    />
                                </Zoom>

                                {/* Поле пароля */}
                                <Zoom in={true} timeout={1600}>
                                    <TextField
                                        label="Пароль"
                                        type="password"
                                        variant="outlined"
                                        fullWidth
                                        value={loginData.password}
                                        onChange={(e) =>
                                            setLoginData({ ...loginData, password: e.target.value })
                                        }
                                        required
                                        InputProps={{
                                            startAdornment: (
                                                <LockIcon sx={{ mr: 1, color: 'primary.main' }} />
                                            )
                                        }}
                                        sx={{
                                            '& .MuiOutlinedInput-root': {
                                                borderRadius: 2,
                                                fontSize: '1.1rem'
                                            }
                                        }}
                                    />
                                </Zoom>

                                <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: -1 }}>
                                    <Button
                                        variant="text"
                                        onClick={() => setResetDialogOpen(true)}
                                        sx={{ textTransform: 'none', fontSize: '0.9rem' }}
                                    >
                                        Забыли пароль?
                                    </Button>
                                </Box>

                                {/* Кнопка входа */}
                                <Zoom in={true} timeout={1800}>
                                    <Button
                                        type="submit"
                                        fullWidth
                                        variant="contained"
                                        disabled={isLoading || isSubmitting}
                                        sx={{
                                            py: 1.5,
                                            borderRadius: 2,
                                            fontSize: '1.1rem',
                                            fontWeight: 600,
                                            textTransform: 'none',
                                            boxShadow: 3,
                                            '&:hover': {
                                                boxShadow: 6,
                                                transform: 'translateY(-2px)',
                                                transition: 'all 0.3s ease'
                                            }
                                        }}
                                        startIcon={(isLoading || isSubmitting) ? <CircularProgress size={20} /> : <LoginIcon />}
                                    >
                                        {(isLoading || isSubmitting) ? 'Вход...' : 'Войти в аккаунт'}
                                    </Button>
                                </Zoom>
                            </Stack>
                        </form>

                        {/* Разделитель */}
                        <Fade in={true} timeout={2000}>
                            <Box sx={{ my: 3 }}>
                                <Divider>
                                    <Typography variant="body2" color="text.secondary">
                                        или
                                    </Typography>
                                </Divider>
                            </Box>
                        </Fade>

                        {/* Кнопка Google */}
                        <Zoom in={true} timeout={2200}>
                            <Button
                                fullWidth
                                variant="outlined"
                                startIcon={<GoogleIcon />}
                                onClick={googleLogin}
                                disabled={isLoading || isSubmitting}
                                sx={{
                                    py: 1.5,
                                    borderRadius: 2,
                                    fontSize: '1rem',
                                    fontWeight: 600,
                                    textTransform: 'none',
                                    borderWidth: 2,
                                    '&:hover': {
                                        borderWidth: 2,
                                        transform: 'translateY(-2px)',
                                        transition: 'all 0.3s ease'
                                    }
                                }}
                            >
                                Войти через Google
                            </Button>
                        </Zoom>

                        {/* Ссылка на регистрацию */}
                        <Fade in={true} timeout={2400}>
                            <Box sx={{ textAlign: 'center', mt: 3 }}>
                                <Typography variant="body2" color="text.secondary">
                                    Нет аккаунта?{' '}
                                    <Button
                                        variant="text"
                                        onClick={() => navigate('/register')}
                                        sx={{
                                            textTransform: 'none',
                                            fontWeight: 600,
                                            color: 'primary.main',
                                            '&:hover': {
                                                backgroundColor: 'transparent',
                                                textDecoration: 'underline'
                                            }
                                        }}
                                    >
                                        Зарегистрироваться
                                    </Button>
                                </Typography>
                            </Box>
                        </Fade>
                    </Paper>

                    <Dialog open={resetDialogOpen} onClose={handleCloseResetDialog} maxWidth="xs" fullWidth>
                        <DialogTitle>Сброс пароля</DialogTitle>
                        <DialogContent>
                            <Typography variant="body2" sx={{ mb: 2 }}>
                                Введите ваш email, и мы отправим ссылку для сброса пароля.
                            </Typography>
                            <TextField
                                autoFocus
                                label="Email"
                                type="email"
                                fullWidth
                                value={resetEmail}
                                onChange={(e) => setResetEmail(e.target.value)}
                                disabled={resetLoading || resetSuccess}
                                sx={{ mb: 2 }}
                            />
                            {resetError && <Alert severity="error" sx={{ mb: 2 }}>{resetError}</Alert>}
                            {resetSuccess && (
                                <Alert severity="success" sx={{ mb: 2 }}>
                                    Ссылка для сброса пароля отправлена на указанный email.
                                </Alert>
                            )}
                        </DialogContent>
                        <DialogActions>
                            <Button onClick={handleCloseResetDialog} disabled={resetLoading}>
                                Закрыть
                            </Button>
                            <Button
                                onClick={handleForgotPassword}
                                variant="contained"
                                disabled={resetLoading || resetSuccess}
                            >
                                {resetLoading ? 'Отправка...' : 'Отправить'}
                            </Button>
                        </DialogActions>
                    </Dialog>
                </Box>
            </Fade>
        </Container>
    );
};