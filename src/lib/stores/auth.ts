import { writable } from 'svelte/store';
import { account } from '$lib/appwrite';
import type { Models } from 'appwrite';

export const user = writable<Models.User<Models.Preferences> | null>(null);
export const loading = writable(true);

export const initAuth = async () => {
    loading.set(true);
    try {
        const u = await account.get();
        user.set(u);
    } catch (e) {
        user.set(null);
    } finally {
        loading.set(false);
    }
};

export const logout = async () => {
    await account.deleteSession('current');
    user.set(null);
};

export const updateName = async (name: string) => {
    const updated = await account.updateName(name);
    user.set(updated);
    return updated;
};

export const updatePassword = async (newPass: string, oldPass: string) => {
    return await account.updatePassword(newPass, oldPass);
};

export const updatePrefs = async (prefs: Models.Preferences) => {
    const currentPrefs = (await account.get()).prefs;
    const updated = await account.updatePrefs({ ...currentPrefs, ...prefs });
    user.set(updated);
    return updated;
};
