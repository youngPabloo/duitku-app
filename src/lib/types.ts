import type { Models } from 'appwrite';

export interface Transaction extends Models.Document {
    userId: string;
    title: string;
    amount: number;
    type: 'income' | 'expense';
    categoryId: string;
    walletId?: string;
    source?: string;
    date: string; // ISO string
    notes?: string;
    createdAt: string;
}

export interface Category extends Models.Document {
    userId: string;
    name: string;
    type: 'income' | 'expense';
    icon?: string;
    color?: string;
    isDefault: boolean;
}

export interface Budget extends Models.Document {
    userId: string;
    categoryId: string;
    amount: number;
    source?: string;
    period: 'monthly' | 'weekly';
    startDate: string;
    endDate: string;
    status: 'active' | 'exceeded';
    createdAt: string;
}

export interface Wallet extends Models.Document {
    userId: string;
    name: string;
    balance: number;
    type: 'Debit' | 'Rekening' | 'Tunai';
    color?: string;
    createdAt: string;
}
