import React from 'react';
import { Container, Paper, Typography, Box, Button } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';

interface AuthFormProps {
    title: string;
    onSubmit: React.FormEventHandler<HTMLFormElement>;
    submitButtonLabel: string;
    isLoading: boolean;
    error?: string | null;
    footerText: string;
    footerLink: string;
    footerLinkText: string;
    children: React.ReactNode;
}

const AuthForm: React.FC<AuthFormProps> = ({
                                               title,
                                               onSubmit,
                                               submitButtonLabel,
                                               isLoading,
                                               error,
                                               footerText,
                                               footerLink,
                                               footerLinkText,
                                               children,
                                           }) => {
    return (
        <Container maxWidth="sm">
            <Paper elevation={3} sx={{ p: 4, mt: 4 }}>
                <Typography variant="h4" component="h1" gutterBottom align="center">
                    {title}
                </Typography>
                <Box component="form" onSubmit={onSubmit} sx={{ mt: 2 }}>
                    {children}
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
                        {isLoading ? `${submitButtonLabel}...` : submitButtonLabel}
                    </Button>
                    <Typography sx={{ mt: 2 }} align="center">
                        {footerText}
                        <RouterLink to={footerLink} style={{ textDecoration: 'none' }}>
                            <Typography
                                component="span"
                                color="primary"
                                sx={{ textDecoration: 'underline', cursor: 'pointer' }}
                            >
                                {footerLinkText}
                            </Typography>
                        </RouterLink>
                    </Typography>
                </Box>
            </Paper>
        </Container>
    );
};

export default AuthForm;
