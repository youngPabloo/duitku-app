<script lang="ts">
    import type { Wallet } from '$lib/types';
    import ChevronDown from 'lucide-svelte/icons/chevron-down';
    import Check from 'lucide-svelte/icons/check';
    import { fly, fade } from 'svelte/transition';
    import CreditCard from 'lucide-svelte/icons/credit-card';
    import Landmark from 'lucide-svelte/icons/landmark';
    import Banknote from 'lucide-svelte/icons/banknote';

    interface Props {
        wallets: Wallet[];
        selectedWalletId: string | undefined;
        onSelect: (walletId: string) => void;
        showAll?: boolean;
    }

    let { wallets, selectedWalletId, onSelect, showAll = false }: Props = $props();
    let isOpen = $state(false);

    const selectedWallet = $derived(
        selectedWalletId === 'all' ? { name: 'Semua', color: '#6B7280' } : wallets.find(w => w.$id === selectedWalletId)
    );

    function handleSelect(id: string) {
        onSelect(id);
        isOpen = false;
    }
</script>

<div class="relative">
    <button
        type="button"
        onclick={() => isOpen = !isOpen}
        class="flex items-center gap-3 rounded-full bg-white px-4 py-2 border border-gray-100 shadow-sm hover:bg-gray-50 transition-all"
    >
        {#if selectedWalletId === 'all'}
            <div class="h-4 w-7 rounded-[4px] bg-gray-500"></div>
            <span class="text-sm font-bold text-gray-700">Semua</span>
        {:else if selectedWallet}
            <div class="h-4 w-7 rounded-[4px]" style="background-color: {selectedWallet.color || '#10B981'}"></div>
            <span class="text-sm font-bold text-gray-700">{selectedWallet.name}</span>
        {:else}
            <div class="h-4 w-7 rounded-[4px] bg-gray-200"></div>
            <span class="text-sm font-bold text-gray-400">Pilih Dompet</span>
        {/if}
        <ChevronDown size={14} class="text-gray-400 transition-transform duration-300 {isOpen ? 'rotate-180' : ''}" />
    </button>

    {#if isOpen}
        <!-- Backdrop -->
        <!-- svelte-ignore a11y_click_events_have_key_events -->
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <div 
            class="fixed inset-0 z-[60]" 
            onclick={() => isOpen = false}
        ></div>

        <div 
            class="absolute right-0 top-full z-[70] mt-2 w-56 overflow-hidden rounded-[24px] border border-gray-100 bg-white p-2 shadow-2xl"
            transition:fly={{ y: 10, duration: 200 }}
        >
            <div class="space-y-1">
                {#if showAll}
                    <button
                        type="button"
                        onclick={() => handleSelect('all')}
                        class="flex w-full items-center gap-3 rounded-xl p-3 transition-all {selectedWalletId === 'all' ? 'bg-black text-white' : 'text-gray-600 hover:bg-gray-50'}"
                    >
                        <div class="h-4 w-7 rounded-[4px] bg-gray-500"></div>
                        <div class="flex flex-col items-start">
                            <span class="text-xs font-bold">Semua</span>
                            <span class="text-[9px] font-medium opacity-60">Semua Dompet</span>
                        </div>
                        {#if selectedWalletId === 'all'}
                            <div class="ml-auto">
                                <Check size={14} />
                            </div>
                        {/if}
                    </button>
                {/if}

                {#each wallets as w}
                    <button
                        type="button"
                        onclick={() => handleSelect(w.$id)}
                        class="flex w-full items-center gap-3 rounded-xl p-3 transition-all {selectedWalletId === w.$id ? 'bg-black text-white' : 'text-gray-600 hover:bg-gray-50'}"
                    >
                        <div class="h-4 w-7 rounded-[4px]" style="background-color: {w.color || '#10B981'}"></div>
                        <div class="flex flex-col items-start">
                            <span class="text-xs font-bold">{w.name}</span>
                            <span class="text-[9px] font-medium opacity-60">{w.type}</span>
                        </div>
                        {#if selectedWalletId === w.$id}
                            <div class="ml-auto">
                                <Check size={14} />
                            </div>
                        {/if}
                    </button>
                {:else}
                    {#if !showAll}
                        <div class="p-4 text-center">
                            <p class="text-[10px] font-bold text-gray-400">Belum ada dompet</p>
                        </div>
                    {/if}
                {/each}
            </div>
        </div>
    {/if}
</div>
