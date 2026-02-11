<script lang="ts">
    import { api } from '$lib/api';
    import { user } from '$lib/stores/auth';
    import { notifications } from '$lib/stores/notifications.svelte';
    import { goto } from '$app/navigation';
    import type { Category, Wallet } from '$lib/types';
    import { onMount } from 'svelte';
    import ArrowLeft from 'lucide-svelte/icons/arrow-left';
    import WalletIcon from 'lucide-svelte/icons/wallet';
    import Calendar from 'lucide-svelte/icons/calendar';
    import AlignLeft from 'lucide-svelte/icons/align-left';
    import CreditCard from 'lucide-svelte/icons/credit-card';
    import Banknote from 'lucide-svelte/icons/banknote';
    import Landmark from 'lucide-svelte/icons/landmark';
    import Tag from 'lucide-svelte/icons/tag';
    import ChevronDown from 'lucide-svelte/icons/chevron-down';
    import X from 'lucide-svelte/icons/x';
    import Check from 'lucide-svelte/icons/check';
    
    let title = $state('');
    let amount = $state('');
    let type = $state<'income' | 'expense'>('expense');
    let categoryId = $state('');
    let source = $state<string>('');
    let date = $state(new Date().toISOString().split('T')[0]);
    let notes = $state('');
    let isSubmitting = $state(false);
    let showCategoryDropdown = $state(false);

    let categories = $state<Category[]>([]);
    let wallets = $state<Wallet[]>([]);

    const selectedCategory = $derived(
        categories.find(c => c.$id === categoryId)
    );

    async function loadData() {
        if (!$user) return;
        try {
            const [catRes, walletRes] = await Promise.all([
                api.getCategories($user.$id),
                api.getWallets($user.$id)
            ]);
            categories = catRes.documents;
            wallets = walletRes.documents;
            
            if (wallets.length > 0) {
                source = wallets[0].name;
            } else {
                source = 'Tunai';
            }
        } catch (e) {
            console.error(e);
        }
    }

    onMount(loadData);

    function getWalletIcon(walletType: string) {
        if (walletType === 'Debit') return CreditCard;
        if (walletType === 'Rekening') return Landmark;
        return Banknote;
    }

    async function submit(e: Event) {
        e.preventDefault();
        if (!$user) return;
        
        isSubmitting = true;
        try {
            const selectedWallet = wallets.find(w => w.name === source);
            const transactionAmount = parseFloat(amount);
            
            await api.createTransaction({
                userId: $user.$id,
                title,
                amount: transactionAmount,
                type,
                categoryId: categoryId || 'general',
                walletId: selectedWallet?.$id,
                date: new Date(date).toISOString(),
                notes
            });

            // Update wallet balance if a wallet is selected
            if (selectedWallet) {
                const currentBalance = selectedWallet.balance;
                const newBalance = type === 'income' 
                    ? currentBalance + transactionAmount 
                    : currentBalance - transactionAmount;
                
                await api.updateWallet(selectedWallet.$id, {
                    balance: newBalance
                });
            }

            notifications.add({
                title: 'Transaksi Berhasil',
                message: `Berhasil menambahkan transaksi "${title}" sebesar ${new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(transactionAmount)}`,
                type: 'success'
            });

            goto('/');
        } catch (err: any) {
            console.error(err);
            notifications.add({
                title: 'Gagal Tambah Transaksi',
                message: err.message || 'Terjadi kesalahan saat menambahkan transaksi',
                type: 'error'
            });
        } finally {
            isSubmitting = false;
        }
    }
</script>

<div class="min-h-screen bg-white">
    <!-- Header -->
    <header class="sticky top-0 z-10 flex items-center bg-white px-6 py-4">
        <button onclick={() => history.back()} class="rounded-full p-2 hover:bg-gray-100">
            <ArrowLeft size={20} />
        </button>
        <h1 class="ml-4 text-lg font-bold">Add Transaction</h1>
    </header>

    <main class="px-6 pb-20">
        <form onsubmit={submit} class="space-y-12">
            <!-- Amount Section -->
            <div class="mt-10 mb-4 text-center">
                <p class="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-400">Amount</p>
                <div class="relative mt-6 flex items-center justify-center">
                    <span class="mr-2 text-2xl font-bold text-gray-400">Rp</span>
                    <input 
                        type="number" 
                        bind:value={amount}
                        placeholder="0"
                        required
                        class="w-full max-w-[280px] border-none bg-transparent text-center text-6xl font-black focus:ring-0 placeholder:text-gray-100"
                    />
                </div>
            </div>

            <!-- Type Toggle -->
            <div class="flex rounded-2xl bg-gray-100 p-1.5">
                <button 
                    type="button"
                    class={`flex-1 rounded-xl py-4 text-sm font-bold transition-all ${type === 'expense' ? 'bg-black text-white shadow-lg' : 'text-gray-500 hover:text-gray-700'}`}
                    onclick={() => type = 'expense'}
                >
                    Expense
                </button>
                <button 
                    type="button"
                    class={`flex-1 rounded-xl py-4 text-sm font-bold transition-all ${type === 'income' ? 'bg-[#CCF281] text-black shadow-lg' : 'text-gray-500 hover:text-gray-700'}`}
                    onclick={() => type = 'income'}
                >
                    Income
                </button>
            </div>

            <!-- Inputs Grid -->
            <div class="space-y-10">
                <!-- Title Input -->
                <div class="group relative">
                    <div class="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-black">
                        <Tag size={20} />
                    </div>
                    <input 
                        type="text" 
                        bind:value={title}
                        placeholder="Transaction Title"
                        required
                        class="w-full rounded-2xl border-gray-100 bg-gray-50 p-5 pl-14 text-sm font-bold focus:border-black focus:bg-white focus:ring-0 transition-all placeholder:text-gray-400"
                    />
                </div>

                <!-- Source Section -->
                <div class="space-y-4">
                    <div class="flex items-center gap-2 px-1">
                        <WalletIcon size={16} class="text-gray-400" />
                        <span class="text-[10px] font-bold uppercase tracking-wider text-gray-400">Source of Funds</span>
                    </div>
                    <div class="flex gap-3 overflow-x-auto pb-4 no-scrollbar -mx-6 px-6">
                        {#each wallets as w}
                            <button 
                                type="button" 
                                class={`flex min-w-[110px] flex-col items-start gap-2 rounded-2xl border p-3.5 transition-all ${source === w.name ? 'border-black bg-black text-white shadow-xl scale-105' : 'border-gray-100 bg-white text-gray-600 hover:border-gray-300'}`}
                                onclick={() => source = w.name}
                            >
                                <div class={`rounded-lg p-2 ${source === w.name ? 'bg-white/10' : 'bg-gray-50'}`}>
                                    <svelte:component this={getWalletIcon(w.type)} size={18} />
                                </div>
                                <div class="mt-1">
                                    <p class="text-[9px] font-bold uppercase tracking-wider text-gray-400">{w.type}</p>
                                    <p class="text-xs font-black whitespace-nowrap">{w.name}</p>
                                </div>
                            </button>
                        {/each}
                        {#if wallets.length === 0}
                            <div class="flex w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-gray-100 p-8 text-center">
                                <WalletIcon size={32} class="mb-2 text-gray-200" />
                                <p class="text-xs font-medium text-gray-400">No wallets found</p>
                                <a href="/budgets" class="mt-2 text-xs font-bold text-black underline">Add Wallet</a>
                            </div>
                        {/if}
                    </div>
                </div>

                <!-- Category & Date Grid -->
                <div class="grid grid-cols-1 gap-6 sm:grid-cols-2">
                    <div class="group relative">
                        <button 
                            type="button"
                            onclick={() => showCategoryDropdown = !showCategoryDropdown}
                            class="flex w-full items-center gap-4 rounded-2xl border-2 border-transparent bg-gray-50 p-5 pl-14 pr-12 text-sm font-bold focus:border-black focus:bg-white transition-all cursor-pointer text-left"
                        >
                            <div class="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-black pointer-events-none">
                                <Tag size={18} />
                            </div>
                            
                            {#if selectedCategory}
                                <span class="flex items-center gap-2 text-black">
                                    <span class="text-lg">{selectedCategory.icon || '📁'}</span>
                                    {selectedCategory.name}
                                </span>
                            {:else}
                                <span class="text-gray-400">Pilih Kategori</span>
                            {/if}

                            <div class={`absolute right-5 top-1/2 -translate-y-1/2 text-gray-400 transition-transform duration-300 ${showCategoryDropdown ? 'rotate-180' : ''}`}>
                                <ChevronDown size={18} />
                            </div>
                        </button>

                        {#if showCategoryDropdown}
                            <!-- Backdrop: Move out or ensure it doesn't block -->
                            <!-- svelte-ignore a11y_click_events_have_key_events -->
                            <!-- svelte-ignore a11y_no_static_element_interactions -->
                            <div 
                                class="fixed inset-0 z-[60]" 
                                onclick={() => showCategoryDropdown = false}
                            ></div>
                            
                            <div class="absolute left-0 right-0 top-full z-[70] mt-2 max-h-64 overflow-y-auto rounded-[24px] border-2 border-gray-100 bg-white p-2 shadow-2xl no-scrollbar">
                                <!-- Debug: {categories.length} categories -->
                                <div class="grid grid-cols-1 gap-1">
                                    {#each categories as cat}
                                        <button
                                            type="button"
                                            onclick={() => {
                                                categoryId = cat.$id;
                                                showCategoryDropdown = false;
                                            }}
                                            class={`flex items-center gap-3 rounded-xl p-3 transition-all ${categoryId === cat.$id ? 'bg-black text-white' : 'text-gray-600 hover:bg-gray-50'}`}
                                        >
                                            <span class="text-xl">{cat.icon || '📁'}</span>
                                            <span class="text-xs font-bold">{cat.name}</span>
                                            {#if categoryId === cat.$id}
                                                <div class="ml-auto">
                                                    <Check size={14} />
                                                </div>
                                            {/if}
                                        </button>
                                    {:else}
                                        <div class="p-8 text-center">
                                            <p class="text-xs font-bold text-gray-400">Belum ada kategori</p>
                                            <p class="mt-1 text-[10px] text-gray-300">Silakan buat kategori di menu Profile</p>
                                        </div>
                                    {/each}
                                </div>
                            </div>
                        {/if}
                    </div>

                    <div class="group relative">
                        <div class="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-black">
                            <Calendar size={18} />
                        </div>
                        <input 
                            type="date" 
                            bind:value={date}
                            required
                            class="w-full rounded-2xl border-gray-100 bg-gray-50 p-5 pl-14 text-sm font-bold focus:border-black focus:bg-white focus:ring-0 transition-all"
                        />
                    </div>
                </div>

                <!-- Notes Input -->
                <div class="group relative">
                    <div class="absolute left-5 top-5 text-gray-400 group-focus-within:text-black">
                        <AlignLeft size={20} />
                    </div>
                    <textarea 
                        bind:value={notes}
                        placeholder="Add some notes..."
                        rows="3"
                        class="w-full rounded-2xl border-gray-100 bg-gray-50 p-5 pl-14 text-sm font-bold focus:border-black focus:bg-white focus:ring-0 transition-all resize-none placeholder:text-gray-400"
                    ></textarea>
                </div>
            </div>

            <!-- Submit Button -->
            <div class="pt-4">
                <button 
                    type="submit" 
                    disabled={isSubmitting}
                    class="w-full rounded-2xl bg-black py-6 text-base font-black text-white shadow-2xl transition-all hover:scale-[1.02] active:scale-95 disabled:opacity-50"
                >
                    {#if isSubmitting}
                        <div class="flex items-center justify-center gap-3">
                            <div class="h-5 w-5 animate-spin rounded-full border-2 border-white/20 border-t-white"></div>
                            <span>Saving...</span>
                        </div>
                    {:else}
                        Save Transaction
                    {/if}
                </button>
            </div>
        </form>
</main>
</div>

<style>
    .no-scrollbar::-webkit-scrollbar {
        display: none;
    }
    .no-scrollbar {
        -ms-overflow-style: none;
        scrollbar-width: none;
    }
    input[type="number"]::-webkit-inner-spin-button,
    input[type="number"]::-webkit-outer-spin-button {
        -webkit-appearance: none;
        margin: 0;
    }
</style>
