import { Client, Account, Databases } from 'appwrite';
import { PUBLIC_APPWRITE_ENDPOINT, PUBLIC_APPWRITE_PROJECT_ID } from '$env/static/public';

export const client = new Client();

client
    .setEndpoint(PUBLIC_APPWRITE_ENDPOINT)
    .setProject(PUBLIC_APPWRITE_PROJECT_ID);

export const account = new Account(client);
export const databases = new Databases(client);

export const DB_ID = 'duitku-db'; // We'll need to create this or define it
export const COLLECTIONS = {
    USERS_SETTINGS: 'users_settings',
    CATEGORIES: 'categories',
    TRANSACTIONS: 'transactions',
    BUDGETS: 'budgets',
    WALLETS: 'wallets',
    SAVINGS_TARGETS: 'savings_targets',
    BILL_REMINDERS: 'bill_reminders'
};
