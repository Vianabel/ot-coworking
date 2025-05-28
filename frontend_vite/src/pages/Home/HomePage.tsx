import { useAuth } from '../../auth/AuthContext';
import { Button, Typography, Container } from '@mui/material';

export const HomePage = () => {
    const { isAuthenticated, role, logout } = useAuth();

    return (
        <Container maxWidth="md">
            <Typography variant="h3" component="h1" gutterBottom>
                Welcome to the App
            </Typography>
            {isAuthenticated && (
                <>
                    <Typography variant="body1">You are logged in as {role}</Typography>
                    <Button variant="contained" color="error" onClick={logout} sx={{ mt: 2 }}>
                        Logout
                    </Button>
                </>
            )}
        </Container>
    );
};