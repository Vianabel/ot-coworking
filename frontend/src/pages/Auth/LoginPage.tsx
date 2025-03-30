import React, { useState } from 'react';
import { useAuth } from '../../auth/AuthContext';
import { useNavigate, Link as RouterLink } from 'react-router-dom';
import { Box, TextField, Button, Typography, Paper, Container } from '@mui/material';

export const LoginPage = () => {
    const [loginData, setLoginData] = useState({ login: '', password: '' });
    const { login, error, isLoading } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            await login(loginData);
            navigate('/');
        } catch (err) {
            console.error('Login error:', err);
        }
    };

    return (
        <Container maxWidth="sm">
            <Paper elevation={3} sx={{ p: 4, mt: 4 }}>
                <Typography variant="h4" component="h1" gutterBottom align="center">
                    Login
                </Typography>
                <Box component="form" onSubmit={handleSubmit} sx={{ mt: 2 }}>
                    <TextField
                        label="Login"
                        variant="outlined"
                        fullWidth
                        margin="normal"
                        value={loginData.login}
                        onChange={(e) => setLoginData({ ...loginData, login: e.target.value })}
                        required
                    />
                    <TextField
                        label="Password"
                        type="password"
                        variant="outlined"
                        fullWidth
                        margin="normal"
                        value={loginData.password}
                        onChange={(e) => setLoginData({ ...loginData, password: e.target.value })}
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
                        {isLoading ? 'Logging in...' : 'Login'}
                    </Button>
                    <Typography sx={{ mt: 2 }} align="center">
                        Don't have an account?{' '}
                        <RouterLink to="/register" style={{ textDecoration: 'none' }}>
                            <Typography component="span" color="primary" sx={{ textDecoration: 'underline' }}>
                                Register
                            </Typography>
                        </RouterLink>
                    </Typography>
                </Box>
            </Paper>
        </Container>
    );
};