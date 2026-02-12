self.addEventListener('push', event => {
    let data = { title: 'Уведомление', body: '' };
    try {
        data = event.data?.json() ?? data;
    } catch (e) {
        data = { title: event.data?.text() || 'Уведомление', body: '' };
    }

    const options = {
        body: data.body,
        icon: data.icon || '/logo192.png',
        badge: data.badge || '/badge.png',
        data: data.data || { url: '/' },
    };

    event.waitUntil(
        self.registration.showNotification(data.title, options)
    );
});

self.addEventListener('notificationclick', event => {
    event.notification.close();
    const urlToOpen = event.notification.data?.url || '/';
    event.waitUntil(clients.openWindow(urlToOpen));
});