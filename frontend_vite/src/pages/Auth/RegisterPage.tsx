import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {Button, TextField} from '@mui/material';
import { useAuth } from '../../auth/AuthContext';
import AuthForm from '../../components/AuthForm';
import { RegisterData } from '../../types/auth';
import GoogleIcon from "@mui/icons-material/Google";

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

    return (
        <AuthForm
            title="Регистрация"
            onSubmit={handleSubmit}
            submitButtonLabel="Зарегистрироваться"
            isLoading={isLoading}
            error={error}
            footerText="Уже есть аккаунт? "
            footerLink="/login"
            footerLinkText="Войти в аккаунт"
        >
            <TextField
                label="Логин"
                variant="outlined"
                fullWidth
                margin="normal"
                value={registerData.email}
                onChange={(e) =>
                    setRegisterData({ ...registerData, email: e.target.value })
                }
                required
            />
            <TextField
                label="Пароль"
                type="password"
                variant="outlined"
                fullWidth
                margin="normal"
                value={registerData.password}
                onChange={(e) =>
                    setRegisterData({ ...registerData, password: e.target.value })
                }
                required
            />

            <Button
                fullWidth
                variant="outlined"
                startIcon={<GoogleIcon />}
                onClick={googleLogin}
                style={{ marginTop: '16px' }}
            >
                Зарегистрироваться через Google
            </Button>
        </AuthForm>
    );
};
