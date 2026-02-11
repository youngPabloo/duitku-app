<script lang="ts">
    import { notifications } from '$lib/stores/notifications.svelte';
    import { fly, fade } from 'svelte/transition';
    import Bell from 'lucide-svelte/icons/bell';
    import X from 'lucide-svelte/icons/x';
    import CheckCircle2 from 'lucide-svelte/icons/check-circle-2';
    import AlertCircle from 'lucide-svelte/icons/alert-circle';
    import Info from 'lucide-svelte/icons/info';
    import Trash2 from 'lucide-svelte/icons/trash-2';
    import DuitkuLogo from '$lib/assets/Duitku.svg';

    let { isOpen = $bindable(false) } = $props();

    const unreadCount = $derived($notifications.filter(n => !n.read).length);

    function close() {
        isOpen = false;
    }

    function getIcon(type: string) {
        switch (type) {
            case 'success': return { component: CheckCircle2, color: 'text-green-500', bg: 'bg-green-50' };
            case 'error': return { component: AlertCircle, color: 'text-red-500', bg: 'bg-red-50' };
            case 'warning': return { component: AlertCircle, color: 'text-yellow-500', bg: 'bg-yellow-50' };
            default: return { component: Info, color: 'text-blue-500', bg: 'bg-blue-50' };
        }
    }

    function formatTime(date: Date) {
        const now = new Date();
        const diff = now.getTime() - date.getTime();
        const minutes = Math.floor(diff / 60000);
        if (minutes < 1) return 'Baru saja';
        if (minutes < 60) return `${minutes}m yang lalu`;
        const hours = Math.floor(minutes / 60);
        if (hours < 24) return `${hours}j yang lalu`;
        return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
    }
</script>

{#if isOpen}
    <!-- Backdrop -->
    <!-- svelte-ignore a11y_click_events_have_key_events -->
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div 
        class="fixed inset-0 z-[100] bg-black/20 backdrop-blur-sm"
        transition:fade={{ duration: 200 }}
        onclick={close}
    ></div>

    <!-- Panel -->
    <div 
        class="fixed right-0 top-0 bottom-0 z-[101] w-full max-w-md bg-white shadow-2xl overflow-hidden flex flex-col"
        transition:fly={{ x: 400, duration: 300 }}
    >
        <!-- Header -->
        <div class="px-6 py-8 border-b border-gray-100 bg-white sticky top-0 z-10">
            <div class="flex items-center justify-between mb-2">
                <div class="flex items-center gap-3">
                    <div class="h-10 w-10 rounded-xl bg-[#CCF281]/20 flex items-center justify-center">
                        <img src={DuitkuLogo} alt="Duitku Logo" class="h-6 w-6 object-contain" />
                    </div>
                    <div>
                        <h2 class="text-xl font-black text-gray-900 tracking-tight">Notifikasi</h2>
                        <p class="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Pusat Informasi Duitku</p>
                    </div>
                </div>
                <button 
                    onclick={close}
                    class="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-400 hover:text-gray-900"
                >
                    <X size={24} />
                </button>
            </div>
            
            {#if unreadCount > 0}
                <div class="flex items-center justify-between mt-6">
                    <span class="text-xs font-bold text-gray-400">Anda memiliki {unreadCount} pesan baru</span>
                    <button 
                        onclick={() => notifications.markAllAsRead()}
                        class="text-xs font-black text-[#CCF281] hover:text-[#b8db74] transition-colors"
                    >
                        Tandai semua dibaca
                    </button>
                </div>
            {/if}
        </div>

        <!-- Content -->
        <div class="flex-1 overflow-y-auto p-6 space-y-4 bg-gray-50/30">
            {#if $notifications.length === 0}
                <div class="flex flex-col items-center justify-center py-20 text-center">
                    <div class="h-20 w-20 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                        <Bell size={32} class="text-gray-300" />
                    </div>
                    <h3 class="text-lg font-black text-gray-900 mb-1">Belum ada notifikasi</h3>
                    <p class="text-sm font-bold text-gray-400 max-w-[200px]">Semua informasi aktivitas Anda akan muncul di sini.</p>
                </div>
            {:else}
                {#each $notifications as n (n.id)}
                    {@const icon = getIcon(n.type)}
                    <div 
                        class="group relative flex gap-4 p-4 bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all duration-300 {n.read ? 'opacity-70' : ''}"
                        transition:fly={{ y: 20, duration: 300 }}
                    >
                        <div class="flex-shrink-0">
                            <div class="h-12 w-12 rounded-xl {icon.bg} flex items-center justify-center {icon.color}">
                                <icon.component size={24} />
                            </div>
                        </div>
                        <div class="flex-1 min-w-0">
                            <div class="flex items-start justify-between mb-1">
                                <h4 class="text-sm font-black text-gray-900 truncate pr-4">{n.title}</h4>
                                <span class="text-[9px] font-bold text-gray-300 uppercase whitespace-nowrap">{formatTime(n.timestamp)}</span>
                            </div>
                            <p class="text-xs font-medium text-gray-500 leading-relaxed line-clamp-2">{n.message}</p>
                            
                            <div class="mt-3 flex items-center gap-3">
                                {#if !n.read}
                                    <button 
                                        onclick={() => notifications.markAsRead(n.id)}
                                        class="text-[10px] font-black text-[#CCF281] uppercase tracking-wider"
                                    >
                                        Baca
                                    </button>
                                {/if}
                                <button 
                                    onclick={() => notifications.remove(n.id)}
                                    class="text-[10px] font-black text-gray-300 hover:text-red-400 uppercase tracking-wider transition-colors"
                                >
                                    Hapus
                                </button>
                            </div>
                        </div>
                        
                        {#if !n.read}
                            <div class="absolute top-4 right-4 h-2 w-2 rounded-full bg-[#CCF281] shadow-[0_0_8px_rgba(204,242,129,0.8)]"></div>
                        {/if}
                    </div>
                {/each}
            {/if}
        </div>

        <!-- Footer -->
        {#if $notifications.length > 0}
            <div class="p-6 border-t border-gray-100 bg-white">
                <button 
                    onclick={() => notifications.clear()}
                    class="w-full flex items-center justify-center gap-2 py-4 rounded-xl border-2 border-dashed border-gray-100 text-sm font-black text-gray-400 hover:border-red-100 hover:text-red-400 transition-all group"
                >
                    <Trash2 size={18} class="group-hover:shake" />
                    Bersihkan Semua
                </button>
            </div>
        {/if}
    </div>
{/if}

<style>
    .shake {
        animation: shake 0.5s cubic-bezier(.36,.07,.19,.97) both;
    }

    @keyframes shake {
        10%, 90% { transform: translate3d(-1px, 0, 0); }
        20%, 80% { transform: translate3d(2px, 0, 0); }
        30%, 50%, 70% { transform: translate3d(-4px, 0, 0); }
        40%, 60% { transform: translate3d(4px, 0, 0); }
    }
</style>
