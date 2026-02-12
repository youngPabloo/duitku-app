<script lang="ts">
    import { user, loading } from '$lib/stores/auth';
    import { notifications } from '$lib/stores/notifications.svelte';
    import { sidebar } from '$lib/stores/sidebar.svelte';
    import { api } from '$lib/api';
    import type { Transaction, Wallet as WalletType, Budget } from '$lib/types';
    import { cn } from '$lib/utils';
    import Bell from 'lucide-svelte/icons/bell';
    import Menu from 'lucide-svelte/icons/menu';
    import ArrowUp from 'lucide-svelte/icons/arrow-up';
    import ArrowDown from 'lucide-svelte/icons/arrow-down';
    import ArrowRightLeft from 'lucide-svelte/icons/arrow-right-left';
    import MoreHorizontal from 'lucide-svelte/icons/more-horizontal';
    import Wallet from 'lucide-svelte/icons/wallet';
    import ShoppingBag from 'lucide-svelte/icons/shopping-bag';
    import Utensils from 'lucide-svelte/icons/utensils';
    import Car from 'lucide-svelte/icons/car';
    import Zap from 'lucide-svelte/icons/zap';
    import Plus from 'lucide-svelte/icons/plus';
    import X from 'lucide-svelte/icons/x';
    import TrendingUp from 'lucide-svelte/icons/trending-up';
    import TrendingDown from 'lucide-svelte/icons/trending-down';
    import WalletDropdown from '$lib/components/WalletDropdown.svelte';

    let transactions = $state<Transaction[]>([]);
    let wallets = $state<WalletType[]>([]);
    let budgets = $state<Budget[]>([]);
    let isLoadingData = $state(false);
    let showMoreModal = $state(false);
    let newCategoryName = $state('');
    let newCategoryIcon = $state('📁');
    let isAddingCategory = $state(false);
    let showEditTransactionModal = $state(false);
    let showDeleteConfirmModal = $state(false);
    let selectedTransaction = $state<Transaction | null>(null);
    let isDeletingTransaction = $state(false);
    let isUpdatingTransaction = $state(false);
    let selectedDashboardWalletId = $state<string>('all');

    // Form state for Edit Transaction
    let editTitle = $state('');
    let editAmount = $state('');
    let editType = $state<'income' | 'expense'>('expense');

    async function loadData() {
        if (!$user) return;
        isLoadingData = true;
        try {
            const [transRes, walletRes, budgetRes] = await Promise.all([
                api.getTransactions($user.$id),
                api.getWallets($user.$id),
                api.getBudgets($user.$id)
            ]);
            transactions = transRes.documents;
            wallets = walletRes.documents;
            budgets = budgetRes.documents;
        } catch (e) {
            console.error(e);
        } finally {
            isLoadingData = false;
        }
    }

    const totalBalance = $derived(
        selectedDashboardWalletId === 'all'
            ? (wallets.length > 0 
                ? wallets.reduce((sum, w) => sum + w.balance, 0) +
                  transactions.filter(t => !t.walletId && t.type === 'income').reduce((acc, t) => acc + t.amount, 0) -
                  transactions.filter(t => !t.walletId && t.type === 'expense').reduce((acc, t) => acc + t.amount, 0)
                : transactions.reduce((acc, t) => t.type === 'income' ? acc + t.amount : acc - t.amount, 0))
            : (wallets.find(w => w.$id === selectedDashboardWalletId)?.balance || 0)
    );

    const filteredTransactionsForDashboard = $derived(
        selectedDashboardWalletId === 'all'
            ? transactions
            : transactions.filter(t => t.walletId === selectedDashboardWalletId)
    );

    const totalSpent = $derived(
        filteredTransactionsForDashboard
            .filter(t => t.type === 'expense' && new Date(t.date).getMonth() === new Date().getMonth())
            .reduce((sum, t) => sum + t.amount, 0)
    );

    const totalBudget = $derived(
        budgets.reduce((sum, b) => sum + b.amount, 0)
    );

    const budgetProgress = $derived(
        totalBudget > 0 ? Math.min((totalSpent / totalBudget) * 100, 100) : 0
    );

    // Stats for Slider
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    
    const expenses30Days = $derived(
        filteredTransactionsForDashboard
            .filter(t => t.type === 'expense' && new Date(t.date) >= thirtyDaysAgo)
            .reduce((sum, t) => sum + t.amount, 0)
    );

    const income30Days = $derived(
        filteredTransactionsForDashboard
            .filter(t => t.type === 'income' && new Date(t.date) >= thirtyDaysAgo)
            .reduce((sum, t) => sum + t.amount, 0)
    );

    // Weekly Comparison
    const startOfThisWeek = new Date(now);
    startOfThisWeek.setDate(now.getDate() - now.getDay());
    startOfThisWeek.setHours(0, 0, 0, 0);

    const startOfLastWeek = new Date(startOfThisWeek);
    startOfLastWeek.setDate(startOfThisWeek.getDate() - 7);

    const incomeThisWeek = $derived(
        filteredTransactionsForDashboard
            .filter(t => t.type === 'income' && new Date(t.date) >= startOfThisWeek)
            .reduce((sum, t) => sum + t.amount, 0)
    );

    const incomeLastWeek = $derived(
        filteredTransactionsForDashboard
            .filter(t => t.type === 'income' && new Date(t.date) >= startOfLastWeek && new Date(t.date) < startOfThisWeek)
            .reduce((sum, t) => sum + t.amount, 0)
    );

    const expenseThisWeek = $derived(
        filteredTransactionsForDashboard
            .filter(t => t.type === 'expense' && new Date(t.date) >= startOfThisWeek)
            .reduce((sum, t) => sum + t.amount, 0)
    );

    const expenseLastWeek = $derived(
        filteredTransactionsForDashboard
            .filter(t => t.type === 'expense' && new Date(t.date) >= startOfLastWeek && new Date(t.date) < startOfThisWeek)
            .reduce((sum, t) => sum + t.amount, 0)
    );

    async function handleAddCategory() {
        if (!newCategoryName || !$user) return;
        isAddingCategory = true;
        try {
            await api.createCategory({
                userId: $user.$id,
                name: newCategoryName,
                icon: newCategoryIcon,
                color: '#000000',
                type: 'expense',
                isDefault: false
            });
            newCategoryName = '';
            showMoreModal = false;
            await loadData();
        } catch (e: any) {
            console.error(e);
            notifications.add({
                title: 'Gagal Tambah Kategori',
                message: e.message || 'Terjadi kesalahan sistem saat menambah kategori',
                type: 'error'
            });
        } finally {
            isAddingCategory = false;
        }
    }

    function openEditTransaction(transaction: Transaction) {
        selectedTransaction = transaction;
        editTitle = transaction.title;
        editAmount = transaction.amount.toString();
        editType = transaction.type;
        showEditTransactionModal = true;
    }

    async function handleDeleteTransaction() {
        if (!selectedTransaction || !$user) return;
        
        isDeletingTransaction = true;
        try {
            // Revert wallet balance first
            if (selectedTransaction.walletId) {
                const wallet = wallets.find(w => w.$id === selectedTransaction?.walletId);
                if (wallet) {
                    const diff = selectedTransaction.type === 'income' 
                        ? -selectedTransaction.amount 
                        : selectedTransaction.amount;
                    
                    await api.updateWallet(wallet.$id, {
                        balance: wallet.balance + diff
                    });
                }
            }
            
            await api.deleteTransaction(selectedTransaction.$id);
            notifications.add({
                title: 'Transaksi Dihapus',
                message: `Transaksi "${selectedTransaction.title}" telah berhasil dihapus.`,
                type: 'success'
            });
            showDeleteConfirmModal = false;
            showEditTransactionModal = false;
            await loadData();
        } catch (e: any) {
            console.error(e);
            notifications.add({
                title: 'Gagal Hapus Transaksi',
                message: e.message || 'Terjadi kesalahan saat menghapus transaksi',
                type: 'error'
            });
        } finally {
            isDeletingTransaction = false;
        }
    }

    async function handleUpdateTransaction() {
        if (!selectedTransaction || !$user) return;
        
        isUpdatingTransaction = true;
        try {
            const newAmount = parseFloat(editAmount);
            
            // Update wallet balance if amount or type changed
            if (selectedTransaction.walletId) {
                const wallet = wallets.find(w => w.$id === selectedTransaction?.walletId);
                if (wallet) {
                    // Revert old transaction first
                    let currentBalance = wallet.balance;
                    currentBalance += (selectedTransaction.type === 'income' ? -selectedTransaction.amount : selectedTransaction.amount);
                    
                    // Apply new transaction
                    currentBalance += (editType === 'income' ? newAmount : -newAmount);
                    
                    await api.updateWallet(wallet.$id, {
                        balance: currentBalance
                    });
                }
            }
            
            await api.updateTransaction(selectedTransaction.$id, {
                title: editTitle,
                amount: newAmount,
                type: editType
            });
            
            notifications.add({
                title: 'Transaksi Diperbarui',
                message: `Transaksi "${editTitle}" telah berhasil diperbarui.`,
                type: 'success'
            });
            
            showEditTransactionModal = false;
            await loadData();
        } catch (e: any) {
            console.error(e);
            notifications.add({
                title: 'Gagal Perbarui Transaksi',
                message: e.message || 'Terjadi kesalahan saat memperbarui transaksi',
                type: 'error'
            });
        } finally {
            isUpdatingTransaction = false;
        }
    }

    $effect(() => {
        if ($user) loadData();
    });

    function formatCurrency(amount: number) {
        return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(amount);
    }

    // Helper to get initials or icon based on category (mock logic for now)
    function getCategoryIcon(catId: string) {
        // In a real app, we'd fetch the category object. For now, we map IDs or use defaults.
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

{#if $loading}
    <div class="flex h-screen items-center justify-center bg-gray-50">
        <div class="h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-black"></div>
    </div>
{:else if $user}
    <div class="min-h-screen bg-gray-50 px-6 pt-12">
        <!-- Header -->
        <header class="mb-8 flex items-center justify-between">
            <button 
                onclick={() => sidebar.open()}
                class="rounded-full bg-white p-3 shadow-sm hover:bg-gray-100"
            >
                <Menu size={20} />
            </button>
            <div class="text-center">
                <h1 class="text-sm font-semibold text-gray-500">My Account</h1>
            </div>
            <button 
                onclick={() => notifications.isOpen = true}
                class="relative rounded-full bg-white p-3 shadow-sm hover:bg-gray-100"
            >
                <Bell size={20} />
                {#if $notifications.some(n => !n.read)}
                    <span class="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-[#CCF281] ring-2 ring-white"></span>
                {/if}
            </button>
        </header>

        <!-- Balance Card -->
        <div class="mb-8 text-center">
            <div class="mb-2 flex justify-center">
                <WalletDropdown 
                    wallets={wallets} 
                    selectedWalletId={selectedDashboardWalletId} 
                    onSelect={(id) => selectedDashboardWalletId = id} 
                    showAll={true}
                />
            </div>
            
            <p class="mb-1 text-sm text-gray-500">Your Balance</p>
            <h2 class="mb-2 text-4xl font-bold tracking-tight text-gray-900">
                {formatCurrency(totalBalance)}
            </h2>
            <div class="inline-flex items-center rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-600">
                <span>💰 You spent {formatCurrency(totalSpent)} this month</span>
            </div>
        </div>

        <!-- Quick Actions -->
        <div class="mb-8 flex justify-between gap-4">
            <a href="/add?type=income" class="flex flex-1 flex-col items-center gap-2">
                <div class="flex h-16 w-16 items-center justify-center rounded-[20px] bg-[#CCF281] text-black shadow-sm transition-transform hover:scale-105">
                    <ArrowDown size={28} />
                </div>
                <span class="text-xs font-bold text-gray-700">Income</span>
            </a>
            <a href="/add?type=expense" class="flex flex-1 flex-col items-center gap-2">
                <div class="flex h-16 w-16 items-center justify-center rounded-[20px] bg-white text-black shadow-sm transition-transform hover:scale-105">
                    <ArrowUp size={28} />
                </div>
                <span class="text-xs font-bold text-gray-700">Expense</span>
            </a>
            <a href="/budgets" class="flex flex-1 flex-col items-center gap-2">
                <div class="flex h-16 w-16 items-center justify-center rounded-[20px] bg-white text-black shadow-sm transition-transform hover:scale-105">
                    <Wallet size={28} />
                </div>
                <span class="text-xs font-bold text-gray-700">Wallets</span>
            </a>
            <button 
                onclick={() => showMoreModal = true}
                class="flex flex-1 flex-col items-center gap-2"
            >
                <div class="flex h-16 w-16 items-center justify-center rounded-[20px] bg-white text-black shadow-sm transition-transform hover:scale-105">
                    <Plus size={28} />
                </div>
                <span class="text-xs font-bold text-gray-700">More</span>
            </button>
        </div>

        <!-- Financial Overview Slider -->
        <div class="mb-8">
            <div class="flex items-center justify-between mb-4">
                <h3 class="text-lg font-black text-gray-900">Financial Overview</h3>
                <a href="/statistics" class="text-xs font-bold text-gray-400 hover:text-black">Lihat Detail &gt;</a>
            </div>
            
            <div class="flex gap-4 overflow-x-auto pb-4 no-scrollbar -mx-6 px-6 snap-x">
                <!-- Card 1: Total Expenses 30 Days -->
                <div class="min-w-[280px] snap-center rounded-[32px] bg-black p-6 text-white shadow-xl">
                    <div class="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-white">
                        <TrendingDown size={20} />
                    </div>
                    <p class="text-xs font-bold uppercase tracking-wider text-white/50">Total Expenses (30 Days)</p>
                    <h4 class="mt-1 text-2xl font-black">{formatCurrency(expenses30Days)}</h4>
                    <div class="mt-4 flex items-center gap-2">
                        <span class="text-[10px] font-bold text-white/30">Pengeluaran 1 bulan terakhir</span>
                    </div>
                </div>

                <!-- Card 2: Total Income 30 Days -->
                <div class="min-w-[280px] snap-center rounded-[32px] bg-[#CCF281] p-6 text-black shadow-xl">
                    <div class="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-black/10 text-black">
                        <TrendingUp size={20} />
                    </div>
                    <p class="text-xs font-bold uppercase tracking-wider text-black/50">Total Income (30 Days)</p>
                    <h4 class="mt-1 text-2xl font-black">{formatCurrency(income30Days)}</h4>
                    <div class="mt-4 flex items-center gap-2">
                        <span class="text-[10px] font-bold text-black/30">Pemasukan 1 bulan terakhir</span>
                    </div>
                </div>

                <!-- Card 3: Income Comparison -->
                <div class="min-w-[280px] snap-center rounded-[32px] bg-white border border-gray-100 p-6 text-black shadow-xl">
                    <div class="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-green-50 text-green-600">
                        <TrendingUp size={20} />
                    </div>
                    <p class="text-xs font-bold uppercase tracking-wider text-gray-400">Income (Minggu Ini vs Lalu)</p>
                    <div class="mt-2 flex items-end gap-3">
                        <h4 class="text-xl font-black">{formatCurrency(incomeThisWeek)}</h4>
                        <span class={`mb-1 text-[10px] font-black ${incomeThisWeek >= incomeLastWeek ? 'text-green-500' : 'text-red-500'}`}>
                            {incomeLastWeek > 0 ? `${((incomeThisWeek - incomeLastWeek) / incomeLastWeek * 100).toFixed(0)}%` : 'New'}
                        </span>
                    </div>
                    <p class="mt-1 text-[10px] font-bold text-gray-400">Minggu Lalu: {formatCurrency(incomeLastWeek)}</p>
                </div>

                <!-- Card 4: Expense Comparison -->
                <div class="min-w-[280px] snap-center rounded-[32px] bg-white border border-gray-100 p-6 text-black shadow-xl">
                    <div class="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-red-600">
                        <TrendingDown size={20} />
                    </div>
                    <p class="text-xs font-bold uppercase tracking-wider text-gray-400">Expenses (Minggu Ini vs Lalu)</p>
                    <div class="mt-2 flex items-end gap-3">
                        <h4 class="text-xl font-black">{formatCurrency(expenseThisWeek)}</h4>
                        <span class={`mb-1 text-[10px] font-black ${expenseThisWeek <= expenseLastWeek ? 'text-green-500' : 'text-red-500'}`}>
                            {expenseLastWeek > 0 ? `${((expenseThisWeek - expenseLastWeek) / expenseLastWeek * 100).toFixed(0)}%` : 'New'}
                        </span>
                    </div>
                    <p class="mt-1 text-[10px] font-bold text-gray-400">Minggu Lalu: {formatCurrency(expenseLastWeek)}</p>
                </div>
            </div>
        </div>

        <!-- Wallet Status (Simplified) -->
        <div class="mb-8">
            <div class="flex items-center justify-between mb-4">
                <h3 class="text-lg font-black text-gray-900">Wallet Status</h3>
                <a href="/budgets" class="text-xs font-bold text-gray-400 hover:text-black">Manage &gt;</a>
            </div>
            <div class="rounded-[28px] bg-gray-100 p-5">
                <div class="flex items-center justify-between mb-2">
                    <span class="text-xs font-bold text-gray-500">Budget Used ({budgetProgress.toFixed(0)}%)</span>
                    <span class="text-xs font-black text-black">{formatCurrency(totalSpent)}</span>
                </div>
                <div class="h-2 w-full overflow-hidden rounded-full bg-white">
                    <div class="h-full rounded-full bg-black transition-all duration-500" style="width: {budgetProgress}%"></div>
                </div>
            </div>
        </div>

        <!-- Transaction History -->
        <div>
            <div class="mb-6 flex items-center justify-between">
                <h3 class="text-xl font-black text-gray-900">Recent Transactions</h3>
                <button onclick={() => import('$app/navigation').then(m => m.goto('/transactions'))} class="text-xs font-bold text-gray-400 hover:text-black transition-colors">View all ></button>
            </div>
            
            <div class="space-y-4">
                {#if filteredTransactionsForDashboard.length === 0}
                    <div class="rounded-3xl bg-white p-12 text-center border-2 border-dashed border-gray-100">
                        <p class="text-sm font-bold text-gray-400">No transactions yet.</p>
                    </div>
                {:else}
                    {#each filteredTransactionsForDashboard.slice(0, 5) as transaction}
                        {@const Icon = getCategoryIcon(transaction.categoryId)}
                        <!-- svelte-ignore a11y_click_events_have_key_events -->
                        <!-- svelte-ignore a11y_no_static_element_interactions -->
                        <div 
                            onclick={() => openEditTransaction(transaction)}
                            class="flex items-center justify-between rounded-[24px] bg-white p-4 shadow-sm border border-gray-50 cursor-pointer hover:bg-gray-50 transition-colors"
                        >
                            <div class="flex items-center gap-4">
                                <div class={cn("flex h-12 w-12 items-center justify-center rounded-2xl", getCategoryColor(transaction.categoryId))}>
                                    <Icon size={20} />
                                </div>
                                <div>
                                    <h5 class="text-sm font-black text-gray-900">{transaction.title}</h5>
                                    <div class="flex items-center gap-2">
                                        <p class="text-[10px] font-bold text-gray-400">
                                            {new Date(transaction.date).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}
                                        </p>
                                        <span class="h-1 w-1 rounded-full bg-gray-200"></span>
                                        <span class="text-[10px] font-bold text-gray-300 uppercase">{transaction.source}</span>
                                    </div>
                                </div>
                            </div>
                            <div class="text-right">
                                <p class={cn("text-sm font-black", transaction.type === 'income' ? "text-green-600" : "text-gray-900")}>
                                    {transaction.type === 'income' ? '+' : '-'} {formatCurrency(transaction.amount)}
                                </p>
                            </div>
                        </div>
                    {/each}
                {/if}
            </div>
        </div>
    </div>

    <!-- More Modal (Add Category) -->
    {#if showMoreModal}
        <div class="fixed inset-0 z-[100] flex flex-col justify-end">
            <!-- Backdrop -->
            <!-- svelte-ignore a11y_click_events_have_key_events -->
            <!-- svelte-ignore a11y_no_static_element_interactions -->
            <div 
                class="absolute inset-0 bg-black/60 backdrop-blur-md"
                onclick={() => showMoreModal = false}
            ></div>

            <!-- Modal Content -->
            <div class="relative w-full rounded-t-[40px] bg-white p-8 pb-12 shadow-2xl transition-all sm:max-w-lg sm:self-center sm:rounded-[40px] sm:pb-8">
                <div class="absolute left-1/2 top-3 h-1.5 w-12 -translate-x-1/2 rounded-full bg-gray-200 sm:hidden"></div>

                <div class="mb-8 mt-2 flex items-center justify-between">
                    <div>
                        <h3 class="text-2xl font-black text-black">More Options</h3>
                        <p class="text-xs font-bold text-gray-400">Tambah kategori atau fitur lainnya</p>
                    </div>
                    <button 
                        onclick={() => showMoreModal = false}
                        class="rounded-full bg-gray-100 p-2 text-gray-400 hover:text-black transition-colors"
                    >
                        <X size={20} />
                    </button>
                </div>

                <div class="space-y-6">
                    <div class="rounded-[32px] border-2 border-gray-100 bg-gray-50 p-6">
                        <h4 class="mb-4 text-sm font-black text-black flex items-center gap-2">
                            <Plus size={16} />
                            Tambah Kategori Baru
                        </h4>
                        
                        <div class="space-y-4">
                            <div class="flex gap-3">
                                <div class="flex h-14 w-14 items-center justify-center rounded-2xl bg-white border-2 border-gray-100 text-2xl">
                                    {newCategoryIcon}
                                </div>
                                <input 
                                    type="text" 
                                    bind:value={newCategoryName}
                                    placeholder="Nama Kategori (misal: Gym)"
                                    class="flex-1 rounded-2xl border-none bg-white p-4 text-sm font-bold shadow-sm focus:ring-2 focus:ring-black transition-all"
                                />
                            </div>

                            <div class="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
                                {#each ['📁', '🍕', '🎮', '🚗', '🏥', '🏠', '🎁', '🏋️', '📚', '👗'] as icon}
                                    <button 
                                        onclick={() => newCategoryIcon = icon}
                                        class={`flex h-10 min-w-[40px] items-center justify-center rounded-xl transition-all ${newCategoryIcon === icon ? 'bg-black text-white' : 'bg-white text-gray-400 hover:bg-gray-100'}`}
                                    >
                                        {icon}
                                    </button>
                                {/each}
                            </div>

                            <button 
                                onclick={handleAddCategory}
                                disabled={isAddingCategory || !newCategoryName}
                                class="w-full rounded-2xl bg-black py-4 text-sm font-black text-white shadow-xl transition-all hover:scale-[1.02] active:scale-95 disabled:opacity-50"
                            >
                                {isAddingCategory ? 'Saving...' : 'Simpan Kategori'}
                            </button>
                        </div>
                    </div>

                    <div class="grid grid-cols-2 gap-4">
                        <a href="/budgets" class="flex flex-col items-center gap-3 rounded-[32px] border-2 border-gray-100 p-6 transition-all hover:border-black">
                            <div class="flex h-12 w-12 items-center justify-center rounded-2xl bg-gray-100 text-black">
                                <Wallet size={24} />
                            </div>
                            <span class="text-xs font-black text-gray-700">Wallets</span>
                        </a>
                        <a href="/statistics" class="flex flex-col items-center gap-3 rounded-[32px] border-2 border-gray-100 p-6 transition-all hover:border-black">
                            <div class="flex h-12 w-12 items-center justify-center rounded-2xl bg-gray-100 text-black">
                                <TrendingUp size={24} />
                            </div>
                            <span class="text-xs font-black text-gray-700">Stats</span>
                        </a>
                    </div>
                </div>
            </div>
        </div>
    {/if}

    <!-- Edit Transaction Modal -->
    {#if showEditTransactionModal && selectedTransaction}
        <div class="fixed inset-0 z-[110] flex flex-col justify-end">
            <!-- Backdrop -->
            <!-- svelte-ignore a11y_click_events_have_key_events -->
            <!-- svelte-ignore a11y_no_static_element_interactions -->
            <div 
                class="absolute inset-0 bg-black/60 backdrop-blur-md"
                onclick={() => showEditTransactionModal = false}
            ></div>

            <!-- Modal Content -->
            <div class="relative w-full rounded-t-[40px] bg-white p-8 pb-12 shadow-2xl transition-all sm:max-w-lg sm:self-center sm:rounded-[40px] sm:pb-8">
                <div class="absolute left-1/2 top-3 h-1.5 w-12 -translate-x-1/2 rounded-full bg-gray-200 sm:hidden"></div>

                <div class="mb-8 mt-2 flex items-center justify-between">
                    <div>
                        <h3 class="text-2xl font-black text-black">Edit Transaction</h3>
                        <p class="text-xs font-bold text-gray-400">Ubah atau hapus transaksi ini</p>
                    </div>
                    <button 
                        onclick={() => showEditTransactionModal = false}
                        class="rounded-full bg-gray-100 p-2 text-gray-400 hover:text-black transition-colors"
                    >
                        <X size={20} />
                    </button>
                </div>

                <div class="space-y-6">
                    <div class="space-y-4">
                        <div>
                            <label class="mb-1.5 block text-[10px] font-black uppercase tracking-wider text-gray-400">Judul Transaksi</label>
                            <input 
                                type="text" 
                                bind:value={editTitle}
                                class="w-full rounded-2xl border-none bg-gray-50 p-4 text-sm font-bold focus:ring-2 focus:ring-black"
                            />
                        </div>

                        <div>
                            <label class="mb-1.5 block text-[10px] font-black uppercase tracking-wider text-gray-400">Nominal</label>
                            <div class="relative">
                                <span class="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-black text-gray-400">Rp</span>
                                <input 
                                    type="number" 
                                    bind:value={editAmount}
                                    class="w-full rounded-2xl border-none bg-gray-50 p-4 pl-12 text-sm font-bold focus:ring-2 focus:ring-black"
                                />
                            </div>
                        </div>

                        <div>
                            <label class="mb-1.5 block text-[10px] font-black uppercase tracking-wider text-gray-400">Jenis</label>
                            <div class="grid grid-cols-2 gap-2">
                                <button 
                                    onclick={() => editType = 'expense'}
                                    class={cn("rounded-xl py-3 text-xs font-black transition-all", editType === 'expense' ? "bg-black text-white" : "bg-gray-100 text-gray-400")}
                                >
                                    Pengeluaran
                                </button>
                                <button 
                                    onclick={() => editType = 'income'}
                                    class={cn("rounded-xl py-3 text-xs font-black transition-all", editType === 'income' ? "bg-[#CCF281] text-black" : "bg-gray-100 text-gray-400")}
                                >
                                    Pemasukan
                                </button>
                            </div>
                        </div>
                    </div>

                    <div class="flex gap-3 pt-2">
                        <button 
                            onclick={() => showDeleteConfirmModal = true}
                            disabled={isDeletingTransaction || isUpdatingTransaction}
                            class="flex-1 rounded-2xl border-2 border-red-50 bg-white py-4 text-sm font-black text-red-500 transition-all hover:bg-red-50 active:scale-95 disabled:opacity-50"
                        >
                            Hapus
                        </button>
                        <button 
                            onclick={handleUpdateTransaction}
                            disabled={isDeletingTransaction || isUpdatingTransaction}
                            class="flex-[2] rounded-2xl bg-black py-4 text-sm font-black text-white shadow-xl transition-all hover:scale-[1.02] active:scale-95 disabled:opacity-50"
                        >
                            {isUpdatingTransaction ? 'Saving...' : 'Simpan Perubahan'}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    {/if}

    <!-- Custom Delete Confirmation Modal -->
    {#if showDeleteConfirmModal}
        <div class="fixed inset-0 z-[120] flex items-center justify-center p-6">
            <!-- Backdrop -->
            <!-- svelte-ignore a11y_click_events_have_key_events -->
            <!-- svelte-ignore a11y_no_static_element_interactions -->
            <div 
                class="absolute inset-0 bg-black/40 backdrop-blur-sm"
                onclick={() => showDeleteConfirmModal = false}
            ></div>

            <!-- Modal Content -->
            <div class="relative w-full max-w-[320px] rounded-[32px] bg-white p-8 text-center shadow-2xl transition-all scale-100">
                <div class="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 text-red-500">
                    <X size={32} strokeWidth={3} />
                </div>
                
                <h3 class="mb-2 text-xl font-black text-gray-900">Hapus Transaksi?</h3>
                <p class="mb-8 text-sm font-bold text-gray-400">Tindakan ini tidak dapat dibatalkan. Saldo dompet akan disesuaikan otomatis.</p>

                <div class="flex flex-col gap-3">
                    <button 
                        onclick={handleDeleteTransaction}
                        disabled={isDeletingTransaction}
                        class="w-full rounded-2xl bg-red-500 py-4 text-sm font-black text-white shadow-lg shadow-red-200 transition-all hover:bg-red-600 active:scale-95 disabled:opacity-50"
                    >
                        {isDeletingTransaction ? 'Menghapus...' : 'Ya, Hapus'}
                    </button>
                    <button 
                        onclick={() => showDeleteConfirmModal = false}
                        disabled={isDeletingTransaction}
                        class="w-full rounded-2xl bg-gray-100 py-4 text-sm font-black text-gray-500 transition-all hover:bg-gray-200 active:scale-95 disabled:opacity-50"
                    >
                        Batal
                    </button>
                </div>
            </div>
        </div>
    {/if}
{:else}
    <div class="flex min-h-screen flex-col items-center justify-center bg-white p-6 text-center">
        <div class="mb-8 flex h-24 w-24 items-center justify-center rounded-3xl bg-[#CCF281] text-black shadow-xl">
             <Wallet size={48} />
        </div>
        <h1 class="mb-2 text-4xl font-bold text-gray-900">Duitku</h1>
        <p class="mb-8 text-gray-500">Smart finance for smart people.</p>
        
        <div class="w-full max-w-sm space-y-4">
            <a href="/login" class="flex w-full items-center justify-center rounded-xl bg-black py-4 font-bold text-white transition-transform hover:scale-[1.02]">
                Login
            </a>
            <a href="/register" class="flex w-full items-center justify-center rounded-xl border-2 border-gray-100 py-4 font-bold text-black transition-colors hover:bg-gray-50">
                Create Account
            </a>
        </div>
    </div>
{/if}
