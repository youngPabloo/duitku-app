import { databases, DB_ID, COLLECTIONS } from '$lib/appwrite';
import { ID, Query } from 'appwrite';
import type { Transaction, Category, Budget, Wallet } from '$lib/types';

export const api = {
    // ... transactions and categories existing methods
    getTransactions: async (userId: string) => {
        return databases.listDocuments<Transaction>(DB_ID, COLLECTIONS.TRANSACTIONS, [
            Query.equal('userId', userId),
            Query.orderDesc('date')
        ]);
    },
    createTransaction: async (data: Omit<Transaction, keyof import('appwrite').Models.Document | 'createdAt'>) => {
        return databases.createDocument(DB_ID, COLLECTIONS.TRANSACTIONS, ID.unique(), {
            ...data,
            createdAt: new Date().toISOString()
        });
    },
    updateTransaction: async (id: string, data: Partial<Omit<Transaction, keyof import('appwrite').Models.Document | 'createdAt'>>) => {
        return databases.updateDocument(DB_ID, COLLECTIONS.TRANSACTIONS, id, data);
    },
    deleteTransaction: async (id: string) => {
        return databases.deleteDocument(DB_ID, COLLECTIONS.TRANSACTIONS, id);
    },
    updateWallet: async (id: string, data: Partial<Omit<Wallet, keyof import('appwrite').Models.Document>>) => {
        return databases.updateDocument(DB_ID, COLLECTIONS.WALLETS, id, data);
    },
    getCategories: async (userId: string) => {
         return databases.listDocuments<Category>(DB_ID, COLLECTIONS.CATEGORIES, [
            Query.equal('userId', userId)
        ]);
    },
    createCategory: async (data: Omit<Category, keyof import('appwrite').Models.Document>) => {
        return databases.createDocument(DB_ID, COLLECTIONS.CATEGORIES, ID.unique(), data);
    },
    // Budget methods
    getBudgets: async (userId: string) => {
        return databases.listDocuments<Budget>(DB_ID, COLLECTIONS.BUDGETS, [
            Query.equal('userId', userId)
        ]);
    },
    createBudget: async (data: Omit<Budget, keyof import('appwrite').Models.Document | 'createdAt'>) => {
        return databases.createDocument(DB_ID, COLLECTIONS.BUDGETS, ID.unique(), {
            ...data,
            createdAt: new Date().toISOString()
        });
    },
    deleteBudget: async (id: string) => {
        return databases.deleteDocument(DB_ID, COLLECTIONS.BUDGETS, id);
    },
    // Wallet methods
    getWallets: async (userId: string) => {
        return databases.listDocuments<Wallet>(DB_ID, COLLECTIONS.WALLETS, [
            Query.equal('userId', userId)
        ]);
    },
    createWallet: async (data: Omit<Wallet, keyof import('appwrite').Models.Document | 'createdAt'>) => {
        return databases.createDocument(DB_ID, COLLECTIONS.WALLETS, ID.unique(), {
            ...data,
            createdAt: new Date().toISOString()
        });
    },
    deleteWallet: async (id: string) => {
        return databases.deleteDocument(DB_ID, COLLECTIONS.WALLETS, id);
    }
};
