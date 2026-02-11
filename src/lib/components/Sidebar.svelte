<script lang="ts">
    import { sidebar } from '$lib/stores/sidebar.svelte';
    import { user, logout } from '$lib/stores/auth';
    import { fly, fade } from 'svelte/transition';
    import { goto } from '$app/navigation';
    import X from 'lucide-svelte/icons/x';
    import Home from 'lucide-svelte/icons/home';
    import ArrowRightLeft from 'lucide-svelte/icons/arrow-right-left';
    import BarChart3 from 'lucide-svelte/icons/bar-chart-3';
    import Wallet from 'lucide-svelte/icons/wallet';
    import User from 'lucide-svelte/icons/user';
    import LogOut from 'lucide-svelte/icons/log-out';
    import DuitkuLogo from '$lib/assets/Duitku.svg';

    const menuItems = [
        { label: 'Dashboard', icon: Home, path: '/' },
        { label: 'Transaksi', icon: ArrowRightLeft, path: '/transactions' },
        { label: 'Statistik', icon: BarChart3, path: '/statistics' },
        { label: 'Anggaran & Dompet', icon: Wallet, path: '/budgets' },
        { label: 'Profil Saya', icon: User, path: '/profile' }
    ];

    async function handleLogout() {
        sidebar.close();
        await logout();
        goto('/login');
    }

    function navigate(path: string) {
        sidebar.close();
        goto(path);
    }

    const avatarUrl = $derived($user ? `https://api.dicebear.com/7.x/lorelei/svg?seed=${$user.$id}&backgroundColor=b6e3f4,c0aede,d1d4f9` : '');
</script>

{#if sidebar.isOpen}
    <!-- Backdrop -->
    <!-- svelte-ignore a11y_click_events_have_key_events -->
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div 
        class="fixed inset-0 bg-black/40 backdrop-blur-sm z-[150] transition-all"
        onclick={() => sidebar.close()}
        transition:fade
    ></div>

    <!-- Sidebar Content -->
    <aside 
        class="fixed top-0 left-0 bottom-0 w-[280px] bg-white z-[151] shadow-2xl flex flex-col"
        transition:fly={{ x: -280, duration: 400 }}
    >
        <!-- Header -->
        <div class="p-8 pb-4">
            <div class="flex items-center justify-between mb-8">
                <div class="flex items-center gap-4">
                    <div class="h-14 w-14 rounded-2xl bg-[#CCF281]/20 flex items-center justify-center shadow-sm">
                        <img src={DuitkuLogo} alt="Duitku Logo" class="h-10 w-10 object-contain" />
                    </div>
                    <div>
                        <h2 class="text-2xl font-black text-gray-900 tracking-tight leading-none">Duitku</h2>
                        <p class="text-[10px] font-bold text-gray-400 uppercase tracking-[0.2em] mt-1">Money Manager</p>
                    </div>
                </div>
                <button 
                    onclick={() => sidebar.close()}
                    class="h-10 w-10 rounded-full bg-gray-50 flex items-center justify-center text-gray-400 hover:text-gray-900 transition-colors"
                >
                    <X size={20} />
                </button>
            </div>

            <!-- User Info -->
            <div class="p-4 rounded-[28px] bg-gray-50 border border-gray-100 flex items-center gap-4 group cursor-pointer hover:bg-white hover:shadow-md transition-all duration-300" onclick={() => navigate('/profile')}>
                <div class="h-14 w-14 rounded-2xl overflow-hidden bg-[#CCF281] flex items-center justify-center shadow-sm ring-4 ring-white group-hover:ring-[#CCF281]/20 transition-all">
                    {#if avatarUrl}
                        <img src={avatarUrl} alt="Avatar" class="w-full h-full object-cover" />
                    {:else}
                        <div class="text-xl font-black text-gray-900">
                            {$user?.name?.charAt(0) || 'U'}
                        </div>
                    {/if}
                </div>
                <div class="flex-1 min-w-0">
                    <p class="text-sm font-black text-gray-900 truncate">{$user?.name || 'User'}</p>
                    <p class="text-[10px] font-bold text-gray-400 truncate tracking-tight">{$user?.email || ''}</p>
                </div>
            </div>
        </div>

        <!-- Menu Items -->
        <nav class="flex-1 p-4 space-y-1">
            {#each menuItems as item}
                <button 
                    onclick={() => navigate(item.path)}
                    class="w-full flex items-center gap-4 p-4 rounded-2xl text-gray-500 font-bold hover:bg-gray-50 hover:text-gray-900 transition-all group"
                >
                    <div class="h-10 w-10 rounded-xl bg-gray-50 flex items-center justify-center group-hover:bg-[#CCF281]/20 group-hover:text-gray-900 transition-colors">
                        <item.icon size={20} />
                    </div>
                    <span class="text-sm">{item.label}</span>
                </button>
            {/each}
        </nav>

        <!-- Footer -->
        <div class="p-8 border-t border-gray-50">
            <button 
                onclick={handleLogout}
                class="w-full flex items-center gap-4 p-4 rounded-2xl text-red-500 font-bold hover:bg-red-50 transition-all"
            >
                <div class="h-10 w-10 rounded-xl bg-red-50 flex items-center justify-center">
                    <LogOut size={20} />
                </div>
                <span class="text-sm">Keluar Akun</span>
            </button>
        </div>
    </aside>
{/if}
