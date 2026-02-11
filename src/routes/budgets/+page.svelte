<script lang="ts">
    import { user } from '$lib/stores/auth';
    import { notifications } from '$lib/stores/notifications.svelte';
    import { api } from '$lib/api';
    import type { Budget, Category, Transaction, Wallet as WalletType } from '$lib/types';
    import { onMount } from 'svelte';
    import Plus from 'lucide-svelte/icons/plus';
    import Wallet from 'lucide-svelte/icons/wallet';
    import ArrowLeft from 'lucide-svelte/icons/arrow-left';
    import Utensils from 'lucide-svelte/icons/utensils';
    import Car from 'lucide-svelte/icons/car';
    import Zap from 'lucide-svelte/icons/zap';
    import ShoppingBag from 'lucide-svelte/icons/shopping-bag';
    import CreditCard from 'lucide-svelte/icons/credit-card';
    import Banknote from 'lucide-svelte/icons/banknote';
    import Landmark from 'lucide-svelte/icons/landmark';

    let budgets = $state<Budget[]>([]);
    let categories = $state<Category[]>([]);
    let transactions = $state<Transaction[]>([]);
    let wallets = $state<WalletType[]>([]);
    let isLoading = $state(true);
    let showAddModal = $state(false);
    let showAddWalletModal = $state(false);

    // Derived state for wallet summary
    const totalBalance = $derived(
        wallets.length > 0 
            ? wallets.reduce((sum, w) => sum + w.balance, 0) + 
              transactions.filter(t => !t.walletId && t.type === 'income').reduce((sum, t) => sum + t.amount, 0) -
              transactions.filter(t => !t.walletId && t.type === 'expense').reduce((sum, t) => sum + t.amount, 0)
            : transactions.reduce((sum, t) => t.type === 'income' ? sum + t.amount : sum - t.amount, 0)
    );
    const totalIncome = $derived(
        transactions
            .filter(t => t.type === 'income' && new Date(t.date).getMonth() === new Date().getMonth() && new Date(t.date).getFullYear() === new Date().getFullYear())
            .reduce((sum, t) => sum + t.amount, 0)
    );
    const totalExpense = $derived(
        transactions
            .filter(t => t.type === 'expense' && new Date(t.date).getMonth() === new Date().getMonth() && new Date(t.date).getFullYear() === new Date().getFullYear())
            .reduce((sum, t) => sum + t.amount, 0)
    );

    // Form state for Budget
    let categoryId = $state('');
    let amount = $state('');
    let period = $state<'monthly' | 'weekly'>('monthly');
    let selectedSource = $state<string>('Semua');

    // Form state for Wallet
    let walletName = $state('');
    let walletBalance = $state('');
    let walletType = $state<'Debit' | 'Rekening' | 'Tunai'>('Tunai');

    async function loadData() {
        if (!$user) return;
        isLoading = true;
        try {
            const [budgetRes, catRes, transRes, walletRes] = await Promise.all([
                api.getBudgets($user.$id),
                api.getCategories($user.$id),
                api.getTransactions($user.$id),
                api.getWallets($user.$id)
            ]);
            budgets = budgetRes.documents;
            categories = catRes.documents;
            transactions = transRes.documents;
            wallets = walletRes.documents;
        } catch (e) {
            console.error(e);
        } finally {
            isLoading = false;
        }
    }

    onMount(loadData);

    async function handleAddWallet(e: Event) {
        e.preventDefault();
        if (!$user) return;

        try {
            await api.createWallet({
                userId: $user.$id,
                name: walletName,
                balance: parseFloat(walletBalance),
                type: walletType
            });
            
            notifications.add({
                title: 'Dompet Ditambahkan',
                message: `Berhasil menambahkan dompet "${walletName}" dengan saldo ${formatCurrency(parseFloat(walletBalance))}`,
                type: 'success'
            });
            
            showAddWalletModal = false;
            walletName = '';
            walletBalance = '';
            await loadData();
        } catch (e: any) {
            console.error('Wallet creation error:', e);
            notifications.add({
                title: 'Gagal Tambah Dompet',
                message: e.message || 'Terjadi kesalahan saat menambahkan dompet',
                type: 'error'
            });
        }
    }

    async function handleAddBudget(e: Event) {
        e.preventDefault();
        if (!$user) return;

        try {
            const startDate = new Date();
            startDate.setDate(1); // Start of month
            const endDate = new Date(startDate);
            endDate.setMonth(endDate.getMonth() + 1);
            endDate.setDate(0); // End of month

            await api.createBudget({
                userId: $user.$id,
                categoryId,
                amount: parseFloat(amount),
                source: selectedSource === 'Semua' ? undefined : selectedSource,
                period,
                startDate: startDate.toISOString(),
                endDate: endDate.toISOString(),
                status: 'active'
            });
            
            const catName = categories.find(c => c.$id === categoryId)?.name || 'Kategori';
            notifications.add({
                title: 'Anggaran Dibuat',
                message: `Berhasil membuat anggaran untuk ${catName} sebesar ${formatCurrency(parseFloat(amount))}`,
                type: 'success'
            });
            
            showAddModal = false;
            categoryId = '';
            amount = '';
            selectedSource = 'Semua';
            await loadData();
        } catch (e: any) {
            console.error('Budget creation error:', e);
            notifications.add({
                title: 'Gagal Tambah Anggaran',
                message: e.message || 'Terjadi kesalahan saat membuat anggaran',
                type: 'error'
            });
        }
    }

    function calculateSpent(catId: string, budgetSource?: string) {
        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        
        return transactions
            .filter(t => 
                t.categoryId === catId && 
                t.type === 'expense' && 
                new Date(t.date) >= startOfMonth &&
                (!budgetSource || (t.walletId && wallets.find(w => w.$id === t.walletId)?.name === budgetSource))
            )
            .reduce((sum, t) => sum + t.amount, 0);
    }

    function formatCurrency(val: number) {
        return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val);
    }

    function getCategoryIcon(catId: string) {
        const map: Record<string, any> = {
            'food': Utensils,
            'transport': Car,
            'bills': Zap,
            'shopping': ShoppingBag
        };
        return map[catId] || Wallet;
    }

    function getCategoryColor(catId: string) {
        const map: Record<string, string> = {
            'food': 'bg-orange-100 text-orange-600',
            'transport': 'bg-blue-100 text-blue-600',
            'bills': 'bg-yellow-100 text-yellow-600',
            'shopping': 'bg-pink-100 text-pink-600'
        };
        return map[catId] || 'bg-gray-100 text-gray-600';
    }
</script>

<div class="min-h-screen bg-gray-50 pb-20">
    <!-- Header -->
    <header class="sticky top-0 z-10 flex items-center justify-between bg-white px-6 py-4 shadow-sm">
        <a href="/" class="rounded-full p-2 hover:bg-gray-100">
            <ArrowLeft size={20} />
        </a>
        <h1 class="text-lg font-bold">Wallets & Budgets</h1>
        <button 
            onclick={() => showAddModal = true}
            class="rounded-full bg-[#CCF281] p-2 text-black shadow-sm hover:scale-105 transition-transform"
        >
            <Plus size={20} />
        </button>
    </header>

    <main class="p-6">
        {#if isLoading}
            <div class="flex justify-center py-10">
                <div class="h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-black"></div>
            </div>
        {:else}
            <!-- Wallet Summary Card -->
            <div class="mb-8 rounded-3xl bg-black p-6 text-white shadow-xl">
                <div class="mb-4 flex items-center justify-between">
                    <div>
                        <p class="text-xs font-medium text-gray-400 uppercase tracking-widest">Total Balance</p>
                        <h2 class="mt-1 text-3xl font-bold">{formatCurrency(totalBalance)}</h2>
                    </div>
                    <button 
                        onclick={() => showAddWalletModal = true}
                        class="rounded-2xl bg-white/10 p-3 hover:bg-white/20 transition-colors"
                    >
                        <Plus size={24} class="text-[#CCF281]" />
                    </button>
                </div>
                
                <div class="grid grid-cols-2 gap-4 mt-6 pt-6 border-t border-white/10">
                    <div>
                        <p class="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Income</p>
                        <p class="text-sm font-bold text-green-400">{formatCurrency(totalIncome)}</p>
                    </div>
                    <div>
                        <p class="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Expense</p>
                        <p class="text-sm font-bold text-red-400">{formatCurrency(totalExpense)}</p>
                    </div>
                </div>
            </div>

            <!-- Wallets Section -->
            {#if wallets.length > 0}
                <div class="mb-8">
                    <div class="mb-4 flex items-center justify-between">
                        <h3 class="font-bold text-gray-900">Your Wallets</h3>
                        <button onclick={() => showAddWalletModal = true} class="text-xs font-bold text-blue-600">Add New</button>
                    </div>
                    <div class="flex gap-4 overflow-x-auto pb-2 no-scrollbar">
                        {#each wallets as wallet}
                            <div class="min-w-[160px] rounded-2xl bg-white p-4 shadow-sm border border-gray-100">
                                <div class="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-gray-50 text-gray-600">
                                    {#if wallet.type === 'Debit'}
                                        <CreditCard size={20} />
                                    {:else if wallet.type === 'Rekening'}
                                        <Landmark size={20} />
                                    {:else}
                                        <Banknote size={20} />
                                    {/if}
                                </div>
                                <p class="text-[10px] font-bold uppercase tracking-wider text-gray-400">{wallet.name}</p>
                                <p class="text-sm font-bold text-gray-900">{formatCurrency(wallet.balance)}</p>
                            </div>
                        {/each}
                    </div>
                </div>
            {/if}

            <div class="mb-4 flex items-center justify-between">
                <h3 class="font-bold text-gray-900">Budget Limits</h3>
                <span class="text-xs text-gray-500">{budgets.length} Active</span>
            </div>

            {#if budgets.length === 0}
                <div class="flex flex-col items-center justify-center py-10 text-center">
                    <div class="mb-4 rounded-full bg-gray-100 p-6">
                        <Wallet size={32} class="text-gray-400" />
                    </div>
                    <h3 class="mb-1 text-base font-bold">No budgets set</h3>
                    <p class="mb-4 text-xs text-gray-500">Create a budget to track your spending limits.</p>
                    <button 
                        onclick={() => showAddModal = true}
                        class="rounded-full bg-black px-6 py-2 text-sm font-bold text-white hover:bg-gray-800"
                    >
                        Create Budget
                    </button>
                </div>
            {:else}
                <div class="space-y-4">
                    {#each budgets as budget}
                        {@const spent = calculateSpent(budget.categoryId, budget.source)}
                        {@const percentage = Math.min((spent / budget.amount) * 100, 100)}
                        {@const isOver = spent > budget.amount}
                        
                        <div class="rounded-2xl bg-white p-5 shadow-sm border border-gray-100">
                            <div class="mb-4 flex items-center justify-between">
                                <div class="flex items-center gap-3">
                                    <div class="rounded-xl p-3 {getCategoryColor(budget.categoryId)}">
                                        <svelte:component this={getCategoryIcon(budget.categoryId)} size={20} />
                                    </div>
                                    <div>
                                        <div class="flex items-center gap-2">
                                            <h4 class="font-bold capitalize">{budget.categoryId}</h4>
                                            {#if budget.source}
                                                <span class="rounded-full bg-gray-100 px-2 py-0.5 text-[8px] font-bold text-gray-500 uppercase">
                                                    {budget.source}
                                                </span>
                                            {/if}
                                        </div>
                                        <p class="text-xs text-gray-500">Limit: {formatCurrency(budget.amount)}</p>
                                    </div>
                                </div>
                                <div class="text-right">
                                    <p class="text-sm font-bold {isOver ? 'text-red-500' : 'text-gray-900'}">
                                        {formatCurrency(spent)}
                                    </p>
                                    <p class="text-xs text-gray-500">Spent</p>
                                </div>
                            </div>

                            <!-- Progress Bar -->
                            <div class="relative h-2 w-full overflow-hidden rounded-full bg-gray-100">
                                <div 
                                    class="h-full rounded-full transition-all duration-500 {isOver ? 'bg-red-500' : 'bg-[#CCF281]'}"
                                    style="width: {percentage}%"
                                ></div>
                            </div>
                            
                            <div class="mt-2 flex justify-between text-[10px] font-medium uppercase tracking-wider text-gray-400">
                                <span>{percentage.toFixed(0)}% used</span>
                                <span>{formatCurrency(Math.max(budget.amount - spent, 0))} left</span>
                            </div>
                        </div>
                    {/each}
                </div>
            {/if}
        {/if}
    </main>
</div>

<!-- Add Budget Modal -->
{#if showAddModal}
    <div class="fixed inset-0 z-[100] flex items-end justify-center bg-black/50 sm:items-center">
        <div class="w-full rounded-t-[2rem] bg-white p-8 pb-12 shadow-xl sm:max-w-md sm:rounded-2xl sm:pb-8">
            <div class="mb-6 flex items-center justify-between">
                <h3 class="text-xl font-bold">New Budget</h3>
                <button onclick={() => showAddModal = false} class="text-gray-400 hover:text-gray-600">
                    ✕
                </button>
            </div>

            <form onsubmit={handleAddBudget} class="space-y-4">
                <div>
                    <label class="mb-1.5 block text-xs font-bold uppercase tracking-wider text-gray-400" for="cat">Category</label>
                    <select 
                        id="cat"
                        bind:value={categoryId}
                        required
                        class="w-full rounded-xl border-gray-200 bg-gray-50 p-4 text-sm focus:border-black focus:ring-0"
                    >
                        <option value="" disabled>Select Category</option>
                        {#each categories as cat}
                            <option value={cat.$id}>{cat.name}</option>
                        {/each}
                        {#if categories.length === 0}
                            <option value="food">Food</option>
                            <option value="transport">Transport</option>
                            <option value="bills">Bills</option>
                            <option value="shopping">Shopping</option>
                        {/if}
                    </select>
                </div>

                <div>
                    <label class="mb-1.5 block text-xs font-bold uppercase tracking-wider text-gray-400" for="amt">Limit Amount</label>
                    <div class="relative">
                        <span class="absolute left-4 top-1/2 -translate-y-1/2 font-bold">Rp</span>
                        <input 
                            id="amt"
                            type="number" 
                            bind:value={amount}
                            placeholder="0"
                            required
                            class="w-full rounded-xl border-gray-200 bg-gray-50 p-4 pl-12 text-sm focus:border-black focus:ring-0"
                        />
                    </div>
                </div>

                <div>
                    <label class="mb-1.5 block text-xs font-bold uppercase tracking-wider text-gray-400">Source of Funds</label>
                    <div class="flex flex-wrap gap-2">
                        <button type="button" 
                            class={`rounded-xl px-4 py-2 text-xs font-bold transition-all ${selectedSource === 'Semua' ? 'bg-black text-white' : 'bg-gray-100 text-gray-500'}`}
                            onclick={() => selectedSource = 'Semua'}>
                            Semua
                        </button>
                        {#each wallets as wallet}
                            <button type="button" 
                                class={`rounded-xl px-4 py-2 text-xs font-bold transition-all ${selectedSource === wallet.name ? 'bg-black text-white' : 'bg-gray-100 text-gray-500'}`}
                                onclick={() => selectedSource = wallet.name}>
                                {wallet.name}
                            </button>
                        {/each}
                    </div>
                </div>

                <div class="pt-4">
                    <button 
                        type="submit"
                        class="w-full rounded-xl bg-[#CCF281] py-4 text-sm font-bold text-black shadow-lg hover:scale-[1.02] transition-transform"
                    >
                        Set Budget
                    </button>
                </div>
            </form>
        </div>
    </div>
{/if}

<!-- Add Wallet Modal -->
{#if showAddWalletModal}
    <div class="fixed inset-0 z-[100] flex items-end justify-center bg-black/50 sm:items-center">
        <div class="w-full rounded-t-[2rem] bg-white p-8 pb-12 shadow-xl sm:max-w-md sm:rounded-2xl sm:pb-8">
            <div class="mb-6 flex items-center justify-between">
                <h3 class="text-xl font-bold">New Wallet</h3>
                <button onclick={() => showAddWalletModal = false} class="text-gray-400 hover:text-gray-600">
                    ✕
                </button>
            </div>

            <form onsubmit={handleAddWallet} class="space-y-4">
                <div>
                    <label class="mb-1.5 block text-xs font-bold uppercase tracking-wider text-gray-400" for="wname">Wallet Name</label>
                    <input 
                        id="wname"
                        type="text" 
                        bind:value={walletName}
                        placeholder="e.g. My Savings"
                        required
                        class="w-full rounded-xl border-gray-200 bg-gray-50 p-4 text-sm focus:border-black focus:ring-0"
                    />
                </div>

                <div>
                    <label class="mb-1.5 block text-xs font-bold uppercase tracking-wider text-gray-400" for="wbal">Initial Balance</label>
                    <div class="relative">
                        <span class="absolute left-4 top-1/2 -translate-y-1/2 font-bold">Rp</span>
                        <input 
                            id="wbal"
                            type="number" 
                            bind:value={walletBalance}
                            placeholder="0"
                            required
                            class="w-full rounded-xl border-gray-200 bg-gray-50 p-4 pl-12 text-sm focus:border-black focus:ring-0"
                        />
                    </div>
                </div>

                <div>
                    <label class="mb-1.5 block text-xs font-bold uppercase tracking-wider text-gray-400">Wallet Type</label>
                    <div class="grid grid-cols-3 gap-2">
                        {#each ['Debit', 'Rekening', 'Tunai'] as t}
                            <button type="button" 
                                class={`rounded-xl py-3 text-[10px] font-bold transition-all ${walletType === t ? 'bg-black text-white' : 'bg-gray-100 text-gray-500'}`}
                                onclick={() => walletType = t as any}>
                                {t}
                            </button>
                        {/each}
                    </div>
                </div>

                <div class="pt-4">
                    <button 
                        type="submit"
                        class="w-full rounded-xl bg-black py-4 text-sm font-bold text-white shadow-lg hover:scale-[1.02] transition-transform"
                    >
                        Create Wallet
                    </button>
                </div>
            </form>
        </div>
    </div>
{/if}

<style>
    .no-scrollbar::-webkit-scrollbar {
        display: none;
    }
    .no-scrollbar {
        -ms-overflow-style: none;
        scrollbar-width: none;
    }
</style>