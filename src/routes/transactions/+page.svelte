<script lang="ts">
    import { user } from '$lib/stores/auth';
    import { api } from '$lib/api';
    import { onMount } from 'svelte';
    import type { Transaction, Category } from '$lib/types';
    import { goto } from '$app/navigation';
    import ArrowLeft from 'lucide-svelte/icons/arrow-left';
    import TrendingUp from 'lucide-svelte/icons/trending-up';
    import TrendingDown from 'lucide-svelte/icons/trending-down';
    import Search from 'lucide-svelte/icons/search';
    import Filter from 'lucide-svelte/icons/filter';
    import ChevronDown from 'lucide-svelte/icons/chevron-down';

    let transactions = $state<Transaction[]>([]);
    let categoriesList = $state<Category[]>([]);
    let isLoading = $state(true);
    let filterValue = $state('all'); // 'all', 'income', 'expense', or categoryId
    let searchQuery = $state('');

    async function loadData() {
        if (!$user) return;
        try {
            const [transRes, catRes] = await Promise.all([
                api.getTransactions($user.$id),
                api.getCategories($user.$id)
            ]);
            transactions = transRes.documents.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
            categoriesList = catRes.documents;
        } catch (e) {
            console.error(e);
        } finally {
            isLoading = false;
        }
    }

    const filteredTransactions = $derived(
        transactions.filter(t => {
            let matchesFilter = true;
            if (filterValue === 'income') matchesFilter = t.type === 'income';
            else if (filterValue === 'expense') matchesFilter = t.type === 'expense';
            else if (filterValue !== 'all') matchesFilter = t.categoryId === filterValue;

            const matchesSearch = t.title.toLowerCase().includes(searchQuery.toLowerCase());
            return matchesFilter && matchesSearch;
        })
    );

    const groupedTransactions = $derived(
        filteredTransactions.reduce((groups, t) => {
            const date = formatDate(t.date);
            if (!groups[date]) groups[date] = [];
            groups[date].push(t);
            return groups;
        }, {} as Record<string, Transaction[]>)
    );

    function getCategoryInfo(catId: string) {
        return categoriesList.find(c => c.$id === catId) || { name: 'Uncategorized', icon: '📁', color: '#94a3b8' };
    }

    function formatCurrency(amount: number) {
        return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(amount);
    }

    function formatDate(dateStr: string) {
        return new Date(dateStr).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
    }

    onMount(loadData);
</script>

<div class="min-h-screen bg-gray-50 pb-24">
    <!-- Header -->
    <div class="sticky top-0 z-20 bg-white px-6 py-6 shadow-sm border-b border-gray-100">
        <div class="flex items-center gap-4 mb-6">
            <button onclick={() => goto('/')} class="p-2 -ml-2 hover:bg-gray-100 rounded-full transition-colors">
                <ArrowLeft size={24} class="text-gray-900" />
            </button>
            <h1 class="text-xl font-black text-gray-900">Semua Transaksi</h1>
        </div>

        <!-- Search & Filter -->
        <div class="space-y-4">
            <div class="relative">
                <Search size={18} class="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                <input 
                    type="text" 
                    bind:value={searchQuery}
                    placeholder="Cari transaksi..." 
                    class="w-full pl-12 pr-4 py-4 bg-gray-50 border-none rounded-2xl text-sm font-bold focus:ring-2 focus:ring-[#CCF281] transition-all"
                />
            </div>
            
            <div class="relative group">
                <div class="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
                    <Filter size={18} />
                </div>
                <select 
                    bind:value={filterValue}
                    class="w-full pl-12 pr-10 py-4 bg-white border border-gray-100 rounded-2xl text-sm font-black text-gray-700 appearance-none focus:ring-2 focus:ring-[#CCF281] focus:border-transparent transition-all shadow-sm"
                >
                    <optgroup label="Tipe Transaksi">
                        <option value="all">Semua Transaksi</option>
                        <option value="income">Pemasukan 💰</option>
                        <option value="expense">Pengeluaran 💸</option>
                    </optgroup>
                    {#if categoriesList.length > 0}
                        <optgroup label="Kategori">
                            {#each categoriesList as category}
                                <option value={category.$id}>{category.name}</option>
                            {/each}
                        </optgroup>
                    {/if}
                </select>
                <div class="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-gray-300">
                    <ChevronDown size={18} />
                </div>
            </div>
        </div>
    </div>

    <!-- Content -->
    <main class="p-6">
        {#if isLoading}
            <div class="flex flex-col items-center justify-center py-20 gap-4">
                <div class="h-12 w-12 border-4 border-[#CCF281] border-t-transparent rounded-full animate-spin"></div>
                <p class="text-sm font-bold text-gray-400">Memuat transaksi...</p>
            </div>
        {:else if Object.keys(groupedTransactions).length === 0}
            <div class="flex flex-col items-center justify-center py-20 text-center">
                <div class="h-24 w-24 bg-gray-100 rounded-full flex items-center justify-center mb-4 text-4xl">
                    empty
                </div>
                <h3 class="text-lg font-black text-gray-900 mb-1">Tidak ada transaksi</h3>
                <p class="text-sm font-bold text-gray-400">Coba ubah filter atau cari kata kunci lain</p>
            </div>
        {:else}
            <div class="space-y-8">
                {#each Object.entries(groupedTransactions) as [date, items]}
                    <div class="space-y-3">
                        <div class="flex items-center gap-3 px-2">
                            <span class="text-[10px] font-black uppercase tracking-[0.2em] text-gray-300">{date}</span>
                            <div class="h-[1px] flex-1 bg-gray-100"></div>
                        </div>
                        
                        <div class="space-y-3">
                            {#each items as transaction}
                                {@const cat = getCategoryInfo(transaction.categoryId)}
                                <button 
                                    class="w-full group relative flex items-center justify-between p-4 bg-white rounded-[28px] border border-gray-100/50 shadow-sm hover:shadow-xl hover:shadow-gray-200/40 transition-all duration-300 active:scale-[0.98] overflow-hidden"
                                >
                                    <!-- Background Decoration -->
                                    <div class="absolute -right-4 -top-4 h-16 w-16 rounded-full opacity-[0.03] transition-transform duration-500 group-hover:scale-150" style="background-color: {transaction.type === 'income' ? '#22c55e' : '#ef4444'}"></div>

                                    <div class="flex items-center gap-4 relative z-10">
                                        <div class="h-14 w-14 rounded-2xl flex items-center justify-center text-2xl shadow-sm transition-transform duration-500 group-hover:rotate-12 group-hover:scale-110" style="background-color: {transaction.type === 'income' ? '#f0fdf4' : '#fef2f2'}">
                                            <span class="drop-shadow-sm">{cat.icon || (transaction.type === 'income' ? '💰' : '💸')}</span>
                                        </div>
                                        <div class="text-left">
                                            <h4 class="text-sm font-black text-gray-900 group-hover:text-black transition-colors line-clamp-1">{transaction.title}</h4>
                                            <div class="flex items-center gap-2 mt-1">
                                                <span class="text-[10px] font-bold px-2.5 py-1 rounded-lg bg-gray-50 text-gray-400 group-hover:bg-gray-100 transition-colors uppercase tracking-wider">
                                                    {cat.name}
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    <div class="text-right relative z-10">
                                        <p class="text-base font-black tracking-tight {transaction.type === 'income' ? 'text-green-500' : 'text-red-500'}">
                                            {transaction.type === 'income' ? '+' : '-'}{formatCurrency(transaction.amount).replace('Rp', '').trim()}
                                        </p>
                                        <p class="text-[9px] font-black text-gray-300 uppercase tracking-[0.1em] mt-0.5">IDR</p>
                                    </div>
                                </button>
                            {/each}
                        </div>
                    </div>
                {/each}
            </div>
        {/if}
    </main>
</div>

<style>
    /* Custom scrollbar for better look */
    :global(body) {
        overflow-x: hidden;
    }
</style>
