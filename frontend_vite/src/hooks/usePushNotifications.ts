import { useEffect } from 'react';
import { useAuth } from '../auth/AuthContext';
import { subscribeUser, getCurrentSubscription, unsubscribeUser } from '../utils/pushSubscription';
import api from '../api/api';

export const usePushNotifications = () => {
    const { isAuthenticated } = useAuth();

    useEffect(() => {
        if ('serviceWorker' in navigator) {
            window.addEventListener('load', async () => {
                try {
                    await navigator.serviceWorker.register('/service-worker.js');
                    console.log('Service Worker registered');
                } catch (err) {
                    console.error('SW registration failed:', err);
                }
            });
        }
    }, []);

    useEffect(() => {
        if (!isAuthenticated) {
            const cleanup = async () => {
                const subscription = await getCurrentSubscription();
                if (subscription) {
                    await api.delete('/push/unsubscribe', {
                        data: { endpoint: subscription.endpoint },
                    });
                    await unsubscribeUser();
                }
            };
            cleanup();
            return;
        }

        const initPush = async () => {
            if (!('Notification' in window)) {
                console.warn('Notification API не поддерживается');
                return;
            }

            const permission = await Notification.requestPermission();
            if (permission !== 'granted') {
                console.warn('Разрешение на уведомления не дано');
                return;
            }

            const subscription = await subscribeUser();
            if (subscription) {
                await api.post('/push/subscribe', subscription);
            }
        };

        initPush();
    }, [isAuthenticated]);
};