import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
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
import { RegisterData } from '../../types/auth';
import GoogleIcon from "@mui/icons-material/Google";
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import LockIcon from '@mui/icons-material/Lock';
import EmailIcon from '@mui/icons-material/Email';

export const RegisterPage = () => {
    const [registerData, setRegisterData] = useState<RegisterData>({
        email: '',
        password: '',
    });
    const [passwordError, setPasswordError] = useState('');
    const { register, error, isLoading } = useAuth();
    const navigate = useNavigate();
    const { googleLogin } = useAuth();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        setPasswordError('');

        try {
            await register(registerData);
            navigate('/');
        } catch (err) {
            console.error('Registration error:', err);
        }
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
                                    <PersonAddIcon sx={{ fontSize: 40, color: 'white' }} />
                                </Box>
                                <Typography variant="h3" fontWeight={700} color="primary.main" gutterBottom>
                                    Регистрация
                                </Typography>
                                <Typography variant="h6" color="text.secondary">
                                    Создайте новый аккаунт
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
                                        value={registerData.email}
                                        onChange={(e) =>
                                            setRegisterData({ ...registerData, email: e.target.value })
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
                                        value={registerData.password}
                                        onChange={(e) =>
                                            setRegisterData({ ...registerData, password: e.target.value })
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

                                {/* Кнопка регистрации */}
                                <Zoom in={true} timeout={1800}>
                                    <Button
                                        type="submit"
                                        fullWidth
                                        variant="contained"
                                        disabled={isLoading}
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
                                        startIcon={isLoading ? <CircularProgress size={20} /> : <PersonAddIcon />}
                                    >
                                        {isLoading ? 'Регистрация...' : 'Зарегистрироваться'}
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
                                disabled={isLoading}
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
                                Зарегистрироваться через Google
                            </Button>
                        </Zoom>

                        {/* Ссылка на вход */}
                        <Fade in={true} timeout={2400}>
                            <Box sx={{ textAlign: 'center', mt: 3 }}>
                                <Typography variant="body2" color="text.secondary">
                                    Уже есть аккаунт?{' '}
                                    <Button
                                        variant="text"
                                        onClick={() => navigate('/login')}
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
                                        Войти в аккаунт
                                    </Button>
                                </Typography>
                            </Box>
                        </Fade>
                    </Paper>
                </Box>
            </Fade>
        </Container>
    );
};