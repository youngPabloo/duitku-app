import { Client, Databases, Permission, Role } from 'node-appwrite';
import dotenv from 'dotenv';

dotenv.config();

const client = new Client()
    .setEndpoint(process.env.PUBLIC_APPWRITE_ENDPOINT)
    .setProject(process.env.PUBLIC_APPWRITE_PROJECT_ID)
    .setKey(process.env.APPWRITE_API_KEY);

const databases = new Databases(client);

const DB_ID = 'duitku-db';

const COLLECTIONS = [
    {
        id: 'users_settings',
        name: 'User Settings',
        attributes: [
            { key: 'userId', type: 'string', size: 255, required: true },
            { key: 'currency', type: 'string', size: 10, required: false, default: 'IDR' },
            { key: 'dateFormat', type: 'string', size: 20, required: false },
            { key: 'theme', type: 'string', size: 20, required: false },
        ]
    },
    {
        id: 'categories',
        name: 'Categories',
        attributes: [
            { key: 'userId', type: 'string', size: 255, required: true },
            { key: 'name', type: 'string', size: 100, required: true },
            { key: 'type', type: 'string', size: 20, required: true }, // income/expense
            { key: 'icon', type: 'string', size: 255, required: false },
            { key: 'color', type: 'string', size: 20, required: false },
            { key: 'isDefault', type: 'boolean', required: false, default: false },
        ]
    },
    {
        id: 'transactions',
        name: 'Transactions',
        attributes: [
            { key: 'userId', type: 'string', size: 255, required: true },
            { key: 'title', type: 'string', size: 255, required: true },
            { key: 'amount', type: 'double', required: true },
            { key: 'type', type: 'string', size: 20, required: true },
            { key: 'categoryId', type: 'string', size: 255, required: true },
            { key: 'walletId', type: 'string', size: 255, required: false },
            { key: 'date', type: 'datetime', required: true },
            { key: 'notes', type: 'string', size: 1000, required: false },
            { key: 'createdAt', type: 'datetime', required: true },
        ]
    },
    {
        id: 'budgets',
        name: 'Budgets',
        attributes: [
            { key: 'userId', type: 'string', size: 255, required: true },
            { key: 'categoryId', type: 'string', size: 255, required: true },
            { key: 'amount', type: 'double', required: true },
            { key: 'source', type: 'string', size: 100, required: false },
            { key: 'period', type: 'string', size: 20, required: true, default: 'monthly' },
            { key: 'startDate', type: 'datetime', required: true },
            { key: 'endDate', type: 'datetime', required: true },
            { key: 'status', type: 'string', size: 20, required: true, default: 'active' },
            { key: 'createdAt', type: 'datetime', required: true },
        ]
    },
    {
        id: 'wallets',
        name: 'Wallets',
        attributes: [
            { key: 'userId', type: 'string', size: 255, required: true },
            { key: 'name', type: 'string', size: 100, required: true },
            { key: 'balance', type: 'double', required: true, default: 0 },
            { key: 'type', type: 'string', size: 20, required: true },
            { key: 'color', type: 'string', size: 20, required: false },
            { key: 'createdAt', type: 'datetime', required: true },
        ]
    },
    {
        id: 'savings_targets',
        name: 'Savings Targets',
        attributes: [
            { key: 'userId', type: 'string', size: 255, required: true },
            { key: 'name', type: 'string', size: 255, required: true },
            { key: 'targetAmount', type: 'double', required: true },
            { key: 'currentAmount', type: 'double', required: true, default: 0 },
            { key: 'deadline', type: 'datetime', required: false },
            { key: 'status', type: 'string', size: 20, required: false, default: 'active' },
        ]
    },
    {
        id: 'bill_reminders',
        name: 'Bill Reminders',
        attributes: [
            { key: 'userId', type: 'string', size: 255, required: true },
            { key: 'title', type: 'string', size: 255, required: true },
            { key: 'amount', type: 'double', required: true },
            { key: 'categoryId', type: 'string', size: 255, required: true },
            { key: 'dueDate', type: 'integer', required: true },
            { key: 'isRecurring', type: 'boolean', required: false, default: false },
            { key: 'lastNotified', type: 'datetime', required: false },
        ]
    }
];

async function setup() {
    if (!process.env.APPWRITE_API_KEY) {
        console.error('Error: APPWRITE_API_KEY is missing in .env');
        return;
    }

    try {
        try {
            await databases.get(DB_ID);
            console.log('Database exists');
        } catch (e) {
            await databases.create(DB_ID, 'Duitku Database');
            console.log('Database created');
        }

        for (const col of COLLECTIONS) {
            let collectionExists = false;
            try {
                await databases.getCollection(DB_ID, col.id);
                console.log(`Collection ${col.name} exists`);
                collectionExists = true;
            } catch (e) {
                console.log(`Creating collection ${col.name}...`);
                await databases.createCollection(DB_ID, col.id, col.name, [
                    Permission.read(Role.users()),
                    Permission.create(Role.users()),
                    Permission.update(Role.users()),
                    Permission.delete(Role.users()),
                ], true);
            }
            
            // Create attributes (idempotent-ish)
            for (const attr of col.attributes) {
                console.log(`Checking attribute ${attr.key} for ${col.name}...`);
                try {
                    // There is no direct "getAttribute" that throws if missing easily without listing all, 
                    // but we can just try to create and catch "already exists" error
                    if (attr.type === 'string') {
                        await databases.createStringAttribute(DB_ID, col.id, attr.key, attr.size, attr.required, attr.default);
                    } else if (attr.type === 'double') {
                        await databases.createFloatAttribute(DB_ID, col.id, attr.key, attr.required, null, attr.default);
                    } else if (attr.type === 'integer') {
                            await databases.createIntegerAttribute(DB_ID, col.id, attr.key, attr.required, null, null, attr.default);
                    } else if (attr.type === 'boolean') {
                        await databases.createBooleanAttribute(DB_ID, col.id, attr.key, attr.required, attr.default);
                    } else if (attr.type === 'datetime') {
                        await databases.createDatetimeAttribute(DB_ID, col.id, attr.key, attr.required, attr.default);
                    }
                    console.log(`Created attribute ${attr.key}`);
                    // wait a bit to avoid race conditions
                    await new Promise(r => setTimeout(r, 500)); 
                } catch (attrErr) {
                    // Ignore if attribute already exists
                    if (attrErr.code === 409) {
                        // console.log(`Attribute ${attr.key} already exists`);
                    } else {
                        console.error(`Failed to create attribute ${attr.key}:`, attrErr.message);
                    }
                }
            }
        }
        console.log('Setup complete!');
    } catch (err) {
        console.error('Setup failed:', err);
    }
}

setup();
