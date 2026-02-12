import api from './api';

export const getGoogleCalendarStatus = () => api.get('/google-calendar/status');
export const setGoogleCalendarAutoAdd = (enabled: boolean) =>
    api.post('/google-calendar/auto-add', {enabled});
export const disconnectGoogleCalendar = () => api.delete('/google-calendar/disconnect');