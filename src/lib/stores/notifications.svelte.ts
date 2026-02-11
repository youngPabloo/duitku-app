import { writable } from 'svelte/store';

export interface Notification {
    id: string;
    title: string;
    message: string;
    type: 'success' | 'error' | 'info' | 'warning';
    timestamp: Date;
    read: boolean;
}

function createNotificationStore() {
    const { subscribe, update } = writable<Notification[]>([]);
    let isOpen = $state(false);

    return {
        subscribe,
        get isOpen() { return isOpen; },
        set isOpen(value: boolean) { isOpen = value; },
        add: (notification: Omit<Notification, 'id' | 'timestamp' | 'read'>) => {
            const id = Math.random().toString(36).substring(2, 9);
            const newNotification: Notification = {
                ...notification,
                id,
                timestamp: new Date(),
                read: false
            };
            update(n => [newNotification, ...n]);
            return id;
        },
        markAsRead: (id: string) => {
            update(n => n.map(item => item.id === id ? { ...item, read: true } : item));
        },
        markAllAsRead: () => {
            update(n => n.map(item => ({ ...item, read: true })));
        },
        remove: (id: string) => {
            update(n => n.filter(item => item.id !== id));
        },
        clear: () => {
            update(() => []);
        }
    };
}

export const notifications = createNotificationStore();
