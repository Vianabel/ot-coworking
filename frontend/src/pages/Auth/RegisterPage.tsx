import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { TextField } from '@mui/material';
import { useAuth } from '../../auth/AuthContext';
import AuthForm from '../../components/AuthForm';
import { RegisterData } from '../../types/auth';

export const RegisterPage = () => {
    const [registerData, setRegisterData] = useState<RegisterData>({
        login: '',
        password: '',
        confirmPassword: '',
    });
    const [passwordError, setPasswordError] = useState('');
    const { register, error, isLoading } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        // Валидация паролей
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
                value={registerData.login}
                onChange={(e) =>
                    setRegisterData({ ...registerData, login: e.target.value })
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
            <TextField
                label="Подтвердите пароль"
                type="password"
                variant="outlined"
                fullWidth
                margin="normal"
                value={registerData.confirmPassword}
                onChange={(e) =>
                    setRegisterData({
                        ...registerData,
                        confirmPassword: e.target.value,
                    })
                }
                error={!!passwordError}
                helperText={passwordError}
                required
            />
        </AuthForm>
    );
};
