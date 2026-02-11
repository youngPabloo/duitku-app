import { writable } from 'svelte/store';

function createSidebarStore() {
    let isOpen = $state(false);

    return {
        get isOpen() { return isOpen; },
        set isOpen(value: boolean) { isOpen = value; },
        toggle: () => { isOpen = !isOpen; },
        close: () => { isOpen = false; },
        open: () => { isOpen = true; }
    };
}

export const sidebar = createSidebarStore();
