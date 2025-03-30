import { useState } from 'react';
import { useAuth } from '../../auth/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Box, TextField, Button, Typography, Link, Paper, Container } from '@mui/material';

export const RegisterPage = () => {
    const [registerData, setRegisterData] = useState({
        login: '',
        password: '',
        confirmPassword: '',
    });
    const [passwordError, setPasswordError] = useState('');
    const { register, error, isLoading } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        // Валидация пароля на фронтенде
        if (registerData.password !== registerData.confirmPassword) {
            setPasswordError('Passwords do not match');
            return;
        }
        setPasswordError('');

        try {
            await register(registerData);
            navigate('/');
        } catch (err) {
            console.error('Registration error:', err);
        }
    };

    return (
        <Container maxWidth="sm">
            <Paper elevation={3} sx={{ p: 4, mt: 4 }}>
                <Typography variant="h4" component="h1" gutterBottom align="center">
                    Register
                </Typography>
                <Box component="form" onSubmit={handleSubmit} sx={{ mt: 2 }}>
                    <TextField
                        label="Login"
                        variant="outlined"
                        fullWidth
                        margin="normal"
                        value={registerData.login}
                        onChange={(e) => setRegisterData({ ...registerData, login: e.target.value })}
                        required
                    />
                    <TextField
                        label="Password"
                        type="password"
                        variant="outlined"
                        fullWidth
                        margin="normal"
                        value={registerData.password}
                        onChange={(e) => setRegisterData({ ...registerData, password: e.target.value })}
                        required
                    />
                    <TextField
                        label="Confirm Password"
                        type="password"
                        variant="outlined"
                        fullWidth
                        margin="normal"
                        value={registerData.confirmPassword}
                        onChange={(e) => setRegisterData({ ...registerData, confirmPassword: e.target.value })}
                        error={!!passwordError}
                        helperText={passwordError}
                        required
                    />
                    {error && (
                        <Typography color="error" sx={{ mt: 2 }}>
                            {error}
                        </Typography>
                    )}
                    <Button
                        type="submit"
                        variant="contained"
                        fullWidth
                        sx={{ mt: 3 }}
                        disabled={isLoading}
                    >
                        {isLoading ? 'Registering...' : 'Register'}
                    </Button>
                    <Typography sx={{ mt: 2 }} align="center">
                        Already have an account?{' '}
                        <Link href="/login" underline="hover">
                            Login
                        </Link>
                    </Typography>
                </Box>
            </Paper>
        </Container>
    );
};