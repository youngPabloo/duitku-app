<script lang="ts">
    import { onMount } from 'svelte';
    import { api } from '$lib/api';
    import { user } from '$lib/stores/auth';
    import type { Transaction, Category } from '$lib/types';
    import ArrowLeft from 'lucide-svelte/icons/arrow-left';
    import TrendingUp from 'lucide-svelte/icons/trending-up';
    import TrendingDown from 'lucide-svelte/icons/trending-down';
    import DollarSign from 'lucide-svelte/icons/dollar-sign';
    import PiggyBank from 'lucide-svelte/icons/piggy-bank';
    import ArrowRight from 'lucide-svelte/icons/arrow-right';
    import Utensils from 'lucide-svelte/icons/utensils';
    import Car from 'lucide-svelte/icons/car';
    import Zap from 'lucide-svelte/icons/zap';
    import ShoppingBag from 'lucide-svelte/icons/shopping-bag';
    import Wallet from 'lucide-svelte/icons/wallet';

    let transactions = $state<Transaction[]>([]);
    let categories = $state<Category[]>([]);
    let isLoading = $state(true);
    let timeFilter = $state<'daily' | 'weekly' | 'monthly'>('daily');

    let apexChart: any;
    let chartJsCanvas: HTMLCanvasElement;
    let chartJsInstance: any;

    async function loadData() {
        if (!$user) return;
        try {
            const [transRes, catRes] = await Promise.all([
                api.getTransactions($user.$id),
                api.getCategories($user.$id)
            ]);
            transactions = transRes.documents;
            categories = catRes.documents;
            
            initCharts();
        } catch (e) {
            console.error(e);
        } finally {
            isLoading = false;
        }
    }

    $effect(() => {
        // Trigger initCharts whenever transactions or timeFilter changes
        if (transactions.length >= 0 && !isLoading) {
            initCharts();
        }
    });

    onMount(() => {
        loadData();
    });

    async function initCharts() {
        if (typeof window === 'undefined') return;

        // Dynamic imports for browser-only libraries
        const [ApexCharts, { Chart, registerables }] = await Promise.all([
            import('apexcharts').then(m => m.default),
            import('chart.js')
        ]);

        Chart.register(...registerables);

        // --- APEX CHARTS (Cash Flow) ---
        let labels: string[] = [];
        let incomeData: number[] = [];
        let expenseData: number[] = [];

        if (timeFilter === 'daily') {
            const last7Days = [...Array(7)].map((_, i) => {
                const d = new Date();
                d.setDate(d.getDate() - i);
                return d.toISOString().split('T')[0];
            }).reverse();

            labels = last7Days.map(d => new Date(d).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }));
            incomeData = last7Days.map(date => transactions.filter(t => t.type === 'income' && t.date.startsWith(date)).reduce((sum, t) => sum + t.amount, 0));
            expenseData = last7Days.map(date => transactions.filter(t => t.type === 'expense' && t.date.startsWith(date)).reduce((sum, t) => sum + t.amount, 0));
        } else if (timeFilter === 'weekly') {
            const last4Weeks = [...Array(4)].map((_, i) => {
                const d = new Date();
                d.setDate(d.getDate() - (i * 7));
                return d;
            }).reverse();

            labels = last4Weeks.map((d, i) => `Week ${i + 1}`);
            incomeData = last4Weeks.map(d => {
                const start = new Date(d);
                start.setDate(start.getDate() - 6);
                return transactions.filter(t => t.type === 'income' && new Date(t.date) >= start && new Date(t.date) <= d).reduce((sum, t) => sum + t.amount, 0);
            });
            expenseData = last4Weeks.map(d => {
                const start = new Date(d);
                start.setDate(start.getDate() - 6);
                return transactions.filter(t => t.type === 'expense' && new Date(t.date) >= start && new Date(t.date) <= d).reduce((sum, t) => sum + t.amount, 0);
            });
        } else if (timeFilter === 'monthly') {
            const last6Months = [...Array(6)].map((_, i) => {
                const d = new Date();
                d.setMonth(d.getMonth() - i);
                return { month: d.getMonth(), year: d.getFullYear() };
            }).reverse();

            labels = last6Months.map(m => new Date(m.year, m.month).toLocaleDateString('id-ID', { month: 'short' }));
            incomeData = last6Months.map(m => transactions.filter(t => {
                const d = new Date(t.date);
                return t.type === 'income' && d.getMonth() === m.month && d.getFullYear() === m.year;
            }).reduce((sum, t) => sum + t.amount, 0));
            expenseData = last6Months.map(m => transactions.filter(t => {
                const d = new Date(t.date);
                return t.type === 'expense' && d.getMonth() === m.month && d.getFullYear() === m.year;
            }).reduce((sum, t) => sum + t.amount, 0));
        }

        const apexOptions = {
            series: [
                { name: 'Income', data: incomeData, color: '#CCF281' },
                { name: 'Expense', data: expenseData, color: '#000000' }
            ],
            chart: {
                type: 'area',
                height: 280,
                toolbar: { show: false },
                fontFamily: 'inherit',
                sparkline: { enabled: false },
                animations: { enabled: true, easing: 'easeinout', speed: 800 }
            },
            dataLabels: { enabled: false },
            stroke: { curve: 'smooth', width: 3 },
            fill: {
                type: 'gradient',
                gradient: {
                    shadeIntensity: 1,
                    opacityFrom: 0.45,
                    opacityTo: 0.05,
                    stops: [20, 100, 100, 100]
                }
            },
            xaxis: {
                categories: labels,
                axisBorder: { show: false },
                axisTicks: { show: false },
                labels: { style: { colors: '#9CA3AF', fontWeight: 600, fontSize: '10px' } }
            },
            yaxis: { show: false },
            grid: { borderColor: '#F3F4F6', strokeDashArray: 4 },
            legend: { show: false },
            tooltip: {
                theme: 'dark',
                x: { show: true },
                y: { formatter: (val: number) => `Rp ${val.toLocaleString('id-ID')}` }
            }
        };

        const chartElement = document.querySelector("#apex-cashflow");
        if (chartElement) {
            if (apexChart) apexChart.destroy();
            apexChart = new ApexCharts(chartElement, apexOptions);
            apexChart.render();
        }

        // --- CHART.JS (Category Distribution) ---
        const expenseTransactions = transactions.filter(t => t.type === 'expense');
        const categoryMap: Record<string, number> = {};
        
        expenseTransactions.forEach(t => {
            const catName = categories.find(c => c.$id === t.categoryId)?.name || 'Other';
            categoryMap[catName] = (categoryMap[catName] || 0) + t.amount;
        });

        const catLabels = Object.keys(categoryMap);
        const catData = Object.values(categoryMap);

        if (chartJsInstance) chartJsInstance.destroy();
        chartJsInstance = new Chart(chartJsCanvas, {
            type: 'doughnut',
            data: {
                labels: catLabels,
                datasets: [{
                    data: catData,
                    backgroundColor: [
                        '#000000', '#CCF281', '#F3F4F6', '#9CA3AF', '#E5E7EB'
                    ],
                    borderWidth: 0,
                    hoverOffset: 4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            usePointStyle: true,
                            padding: 20,
                            font: { weight: 'bold', size: 12 }
                        }
                    },
                    tooltip: {
                        callbacks: {
                            label: (context: any) => {
                                const val = context.raw as number;
                                return ` Rp ${val.toLocaleString('id-ID')}`;
                            }
                        }
                    }
                },
                cutout: '75%'
            }
        });
    }

    const totalIncome = $derived(transactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0));
    const totalExpense = $derived(transactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0));
    const savings = $derived(totalIncome - totalExpense);
    const savingsRate = $derived(totalIncome > 0 ? Math.round((savings / totalIncome) * 100) : 0);

    const topCategories = $derived(() => {
        const expenseTransactions = transactions.filter(t => t.type === 'expense');
        const categoryMap: Record<string, { amount: number, id: string }> = {};
        
        expenseTransactions.forEach(t => {
            if (!categoryMap[t.categoryId]) {
                categoryMap[t.categoryId] = { amount: 0, id: t.categoryId };
            }
            categoryMap[t.categoryId].amount += t.amount;
        });

        return Object.values(categoryMap)
            .sort((a, b) => b.amount - a.amount)
            .slice(0, 4)
            .map(item => {
                const cat = categories.find(c => c.$id === item.id);
                return {
                    name: cat?.name || 'Lainnya',
                    amount: item.amount,
                    percentage: totalExpense > 0 ? Math.round((item.amount / totalExpense) * 100) : 0,
                    id: item.id
                };
            });
    });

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

    function formatCurrency(amount: number) {
        return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(amount);
    }
</script>

<div class="min-h-screen bg-gray-50 pb-24">
    <!-- Header -->
    <header class="sticky top-0 z-10 flex items-center justify-between bg-white px-6 py-4 shadow-sm">
        <div class="flex items-center gap-4">
            <button onclick={() => history.back()} class="rounded-full p-2 hover:bg-gray-100">
                <ArrowLeft size={20} />
            </button>
            <h1 class="text-lg font-black uppercase tracking-tight">Statistics</h1>
        </div>
    </header>

    <main class="p-6 space-y-8">
        <!-- Summary Cards -->
        <div class="space-y-4">
            <div class="grid grid-cols-2 gap-4">
                <div class="rounded-[32px] bg-white p-6 shadow-sm border border-gray-100 flex flex-col justify-between">
                    <div class="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#CCF281]/20 text-green-700">
                        <TrendingUp size={24} />
                    </div>
                    <div>
                        <p class="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-1">Income</p>
                        <p class="text-lg font-black text-gray-900">{formatCurrency(totalIncome)}</p>
                    </div>
                </div>
                <div class="rounded-[32px] bg-white p-6 shadow-sm border border-gray-100 flex flex-col justify-between">
                    <div class="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600">
                        <TrendingDown size={24} />
                    </div>
                    <div>
                        <p class="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-1">Expense</p>
                        <p class="text-lg font-black text-gray-900">{formatCurrency(totalExpense)}</p>
                    </div>
                </div>
            </div>

            <!-- Savings Card -->
            <div class="rounded-[32px] bg-black p-6 text-white shadow-xl relative overflow-hidden">
                <div class="relative z-10 flex items-center justify-between">
                    <div>
                        <p class="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-1">Total Savings</p>
                        <h3 class="text-2xl font-black">{formatCurrency(savings)}</h3>
                        <div class="mt-2 flex items-center gap-2">
                            <span class="inline-flex items-center rounded-full bg-[#CCF281] px-2 py-0.5 text-[10px] font-black text-black">
                                {savingsRate}% Rate
                            </span>
                            <span class="text-[10px] font-bold text-gray-400">from total income</span>
                        </div>
                    </div>
                    <div class="h-14 w-14 rounded-2xl bg-white/10 flex items-center justify-center text-[#CCF281]">
                        <PiggyBank size={28} />
                    </div>
                </div>
                <!-- Decorative background elements -->
                <div class="absolute -right-4 -top-4 h-24 w-24 rounded-full bg-[#CCF281]/10 blur-2xl"></div>
            </div>
        </div>

        <!-- Cash Flow Chart (ApexCharts) -->
        <section>
            <div class="mb-4 flex items-center justify-between">
                <div>
                    <h2 class="text-sm font-black uppercase tracking-widest text-gray-900">Cash Flow</h2>
                    <p class="text-[10px] font-bold text-gray-400">INCOME VS EXPENSE</p>
                </div>
                <div class="flex rounded-xl bg-gray-100 p-1">
                    <button 
                        class={`px-3 py-1.5 text-[10px] font-bold uppercase transition-all ${timeFilter === 'daily' ? 'bg-white text-black shadow-sm rounded-lg' : 'text-gray-400'}`}
                        onclick={() => timeFilter = 'daily'}
                    >
                        Day
                    </button>
                    <button 
                        class={`px-3 py-1.5 text-[10px] font-bold uppercase transition-all ${timeFilter === 'weekly' ? 'bg-white text-black shadow-sm rounded-lg' : 'text-gray-400'}`}
                        onclick={() => timeFilter = 'weekly'}
                    >
                        Week
                    </button>
                    <button 
                        class={`px-3 py-1.5 text-[10px] font-bold uppercase transition-all ${timeFilter === 'monthly' ? 'bg-white text-black shadow-sm rounded-lg' : 'text-gray-400'}`}
                        onclick={() => timeFilter = 'monthly'}
                    >
                        Month
                    </button>
                </div>
            </div>
            <div class="rounded-[32px] bg-white p-6 shadow-sm border border-gray-100">
                <div id="apex-cashflow" class="min-h-[280px]"></div>
                <div class="mt-4 flex justify-center gap-6">
                    <div class="flex items-center gap-2">
                        <span class="h-2 w-2 rounded-full bg-[#CCF281]"></span>
                        <span class="text-[10px] font-bold uppercase text-gray-500">Income</span>
                    </div>
                    <div class="flex items-center gap-2">
                        <span class="h-2 w-2 rounded-full bg-black"></span>
                        <span class="text-[10px] font-bold uppercase text-gray-500">Expense</span>
                    </div>
                </div>
            </div>
        </section>

        <!-- Spending Distribution & Top Categories -->
        <div class="grid grid-cols-1 gap-8">
            <!-- Category Chart (Chart.js) -->
            <section>
                <div class="mb-4 flex items-center justify-between">
                    <div>
                        <h2 class="text-sm font-black uppercase tracking-widest text-gray-900">Distribution</h2>
                        <p class="text-[10px] font-bold text-gray-400">BY CATEGORY</p>
                    </div>
                </div>
                <div class="rounded-[32px] bg-white p-8 shadow-sm border border-gray-100">
                    <div class="relative h-64">
                        <canvas bind:this={chartJsCanvas}></canvas>
                        <div class="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                            <p class="text-[10px] font-bold uppercase tracking-widest text-gray-400">Total</p>
                            <p class="text-lg font-black text-gray-900">{formatCurrency(totalExpense)}</p>
                        </div>
                    </div>
                </div>
            </section>

            <!-- Top Spending Categories List -->
            <section>
                <div class="mb-4 flex items-center justify-between">
                    <div>
                        <h2 class="text-sm font-black uppercase tracking-widest text-gray-900">Top Spending</h2>
                        <p class="text-[10px] font-bold text-gray-400">MOST EXPENSIVE CATEGORIES</p>
                    </div>
                </div>
                <div class="rounded-[32px] bg-white p-6 shadow-sm border border-gray-100 space-y-4">
                    {#each topCategories() as category}
                        <div class="flex items-center gap-4">
                            <div class={`h-12 w-12 rounded-2xl flex items-center justify-center ${getCategoryColor(category.id)}`}>
                                <svelte:component this={getCategoryIcon(category.id)} size={20} />
                            </div>
                            <div class="flex-1 min-w-0">
                                <div class="flex items-center justify-between mb-1">
                                    <p class="text-sm font-black text-gray-900 truncate">{category.name}</p>
                                    <p class="text-sm font-black text-gray-900">{formatCurrency(category.amount)}</p>
                                </div>
                                <div class="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                                    <div 
                                        class="h-full bg-black rounded-full transition-all duration-1000" 
                                        style="width: {category.percentage}%"
                                    ></div>
                                </div>
                                <p class="text-[10px] font-bold text-gray-400 mt-1 uppercase tracking-tight">
                                    {category.percentage}% of total expenses
                                </p>
                            </div>
                        </div>
                    {:else}
                        <div class="py-8 text-center">
                            <div class="h-16 w-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
                                <DollarSign size={24} class="text-gray-300" />
                            </div>
                            <p class="text-sm font-bold text-gray-400">No expense data yet</p>
                        </div>
                    {/each}
                </div>
            </section>
        </div>

        <!-- Insights -->
        <section class="rounded-[40px] bg-[#CCF281] p-8 text-black shadow-xl relative overflow-hidden">
            <div class="relative z-10">
                <div class="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-black text-[#CCF281]">
                    <Zap size={28} />
                </div>
                <h3 class="mb-3 text-2xl font-black tracking-tight">Financial Insight</h3>
                <p class="text-sm font-bold text-black/70 leading-relaxed max-w-[280px]">
                    {#if totalIncome > totalExpense}
                        Luar biasa! Kamu berhasil menabung <span class="text-black font-black">{formatCurrency(savings)}</span> periode ini. Terus pertahankan pola ini!
                    {:else if totalIncome < totalExpense}
                        Pengeluaranmu melebihi pendapatan. Coba cek kategori <span class="text-black font-black">{topCategories()[0]?.name || 'teratas'}</span> untuk melihat di mana kamu bisa berhemat.
                    {:else}
                        Pendapatan dan pengeluaranmu seimbang. Mulai catat lebih rutin untuk melihat tren jangka panjangmu!
                    {/if}
                </p>
                <button class="mt-6 flex items-center gap-2 text-[10px] font-black uppercase tracking-widest border-b-2 border-black pb-1 hover:gap-3 transition-all">
                    Detail Report <ArrowRight size={14} />
                </button>
            </div>
            <!-- Abstract background shape -->
            <div class="absolute -right-8 -bottom-8 h-48 w-48 rounded-full bg-black/5 blur-3xl"></div>
        </section>
    </main>
</div>

<style>
    :global(.apexcharts-tooltip) {
        border-radius: 16px !important;
        box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1) !important;
    }
</style>