<script lang="ts">
    import { user, logout } from '$lib/stores/auth';
    import { api } from '$lib/api';
    import { onMount } from 'svelte';
    import type { Wallet, Transaction } from '$lib/types';
    import { goto } from '$app/navigation';
    import { fly, fade } from 'svelte/transition';
    import ArrowRight from 'lucide-svelte/icons/arrow-right';
    import LogOut from 'lucide-svelte/icons/log-out';
    import User from 'lucide-svelte/icons/user';
    import Settings from 'lucide-svelte/icons/settings';
    import ShieldCheck from 'lucide-svelte/icons/shield-check';
    import HelpCircle from 'lucide-svelte/icons/help-circle';
    import WalletIcon from 'lucide-svelte/icons/wallet';
    import ChevronRight from 'lucide-svelte/icons/chevron-right';
    import X from 'lucide-svelte/icons/x';
    import Bell from 'lucide-svelte/icons/bell';
    import { notifications } from '$lib/stores/notifications.svelte';
    import { updateName, updatePassword, updatePrefs } from '$lib/stores/auth';

    let wallets = $state<Wallet[]>([]);
    let transactions = $state<Transaction[]>([]);
    let isLoading = $state(true);

    // Modal states
    let activeModal = $state<string | null>(null);
    let newName = $state('');
    let oldPassword = $state('');
    let newPassword = $state('');
    let confirmPassword = $state('');
    let isSaving = $state(false);

    // Reminder states
    let reminderEnabled = $state(false);
    let reminderTime = $state('17:00');

    $effect(() => {
        const prefs = $user?.prefs as any;
        if (prefs) {
            reminderEnabled = prefs.reminderEnabled ?? false;
            reminderTime = prefs.reminderTime ?? '17:00';
        }
    });

    async function loadStats() {
        if (!$user) return;
        try {
            const [wRes, tRes] = await Promise.all([
                api.getWallets($user.$id),
                api.getTransactions($user.$id)
            ]);
            wallets = wRes.documents;
            transactions = tRes.documents;
        } catch (e) {
            console.error(e);
        } finally {
            isLoading = false;
        }
    }

    const totalBalance = $derived(
        wallets.reduce((sum, w) => sum + w.balance, 0)
    );

    const totalTransactions = $derived(transactions.length);

    const randomAvatar = $derived($user ? `https://api.dicebear.com/7.x/lorelei/svg?seed=${$user.$id}&backgroundColor=b6e3f4,c0aede,d1d4f9` : '');
    const randomCover = $derived($user ? `https://images.unsplash.com/photo-1557683316-973673baf926?q=80&w=800&auto=format&fit=crop` : '');

    onMount(loadStats);

    async function handleLogout() {
        if (confirm('Apakah Anda yakin ingin keluar?')) {
            await logout();
            goto('/login');
        }
    }

    function formatCurrency(amount: number) {
        return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(amount);
    }

    async function handleUpdateName() {
        if (!newName) return;
        isSaving = true;
        try {
            await updateName(newName);
            notifications.add({
                title: 'Profil Diperbarui',
                message: 'Nama Anda berhasil diubah!',
                type: 'success'
            });
            activeModal = null;
        } catch (e: any) {
            notifications.add({
                title: 'Gagal Memperbarui',
                message: e.message || 'Terjadi kesalahan saat mengubah nama',
                type: 'error'
            });
        } finally {
            isSaving = false;
        }
    }

    async function handleUpdatePassword() {
        if (!oldPassword || !newPassword) return;
        if (newPassword !== confirmPassword) {
            notifications.add({
                title: 'Password Tidak Cocok',
                message: 'Konfirmasi password harus sama dengan password baru',
                type: 'warning'
            });
            return;
        }
        isSaving = true;
        try {
            await updatePassword(newPassword, oldPassword);
            notifications.add({
                title: 'Password Diperbarui',
                message: 'Password Anda berhasil diubah!',
                type: 'success'
            });
            activeModal = null;
            oldPassword = '';
            newPassword = '';
            confirmPassword = '';
        } catch (e: any) {
            notifications.add({
                title: 'Gagal Memperbarui',
                message: e.message || 'Pastikan password lama Anda benar',
                type: 'error'
            });
        } finally {
            isSaving = false;
        }
    }

    async function handleToggleReminder() {
        try {
            await updatePrefs({
                reminderEnabled: !reminderEnabled
            });
            notifications.add({
                title: 'Pengingat Diperbarui',
                message: !reminderEnabled ? 'Pengingat harian diaktifkan' : 'Pengingat harian dimatikan',
                type: 'success'
            });
        } catch (e: any) {
            notifications.add({
                title: 'Gagal Memperbarui',
                message: e.message || 'Terjadi kesalahan saat mengubah pengingat',
                type: 'error'
            });
        }
    }

    async function handleUpdateTime() {
        isSaving = true;
        try {
            await updatePrefs({
                reminderTime: reminderTime
            });
            notifications.add({
                title: 'Waktu Pengingat Disimpan',
                message: `Kami akan mengingatkan Anda setiap hari pada jam ${reminderTime}`,
                type: 'success'
            });
        } catch (e: any) {
            notifications.add({
                title: 'Gagal Menyimpan',
                message: e.message || 'Terjadi kesalahan saat menyimpan waktu',
                type: 'error'
            });
        } finally {
            isSaving = false;
        }
    }

    function openInfoModal() {
        newName = $user?.name || '';
        activeModal = 'info';
    }
</script>

<style>
    @keyframes float {
        0%, 100% { transform: translateY(0px); }
        50% { transform: translateY(-10px); }
    }
    .animate-float {
        animation: float 4s ease-in-out infinite;
    }
</style>

<div class="min-h-screen bg-gray-50 pb-24">
    <!-- Header/Cover -->
    <div class="h-56 bg-gradient-to-br from-[#FFDEE9] to-[#B5FFFC] relative">
        <div class="absolute inset-0 opacity-40" style="background-image: radial-gradient(#fff 2px, transparent 2px); background-size: 20px 20px;"></div>
        
        {#if randomAvatar}
            <!-- Cute Floating Particles -->
            <div class="absolute inset-0 pointer-events-none overflow-hidden">
                <div class="absolute top-10 left-[10%] animate-bounce opacity-60 text-3xl">☁️</div>
                <div class="absolute top-20 right-[15%] animate-pulse opacity-60 text-3xl">🌈</div>
                <div class="absolute top-5 right-[30%] animate-bounce opacity-60 text-2xl" style="animation-delay: 1s">🍭</div>
                <div class="absolute top-12 left-[40%] animate-pulse opacity-40 text-4xl">✨</div>
            </div>
        {/if}
        
        <!-- Profile Info Floating -->
        <div class="absolute -bottom-16 left-6 right-6 flex items-center gap-6 z-10">
            <div class="relative group">
                <div class="h-32 w-32 rounded-[40px] bg-white border-[6px] border-white overflow-hidden shadow-2xl transition-transform duration-500 group-hover:scale-110 animate-float">
                    {#if randomAvatar}
                        <img src={randomAvatar} alt="Avatar" class="w-full h-full object-cover" />
                    {:else}
                        <div class="w-full h-full bg-[#CCF281] flex items-center justify-center text-black">
                            <User size={64} strokeWidth={2.5} />
                        </div>
                    {/if}
                </div>
                <!-- Cute badge animation -->
                <div class="absolute -top-1 -right-1 h-10 w-10 bg-yellow-400 rounded-full border-4 border-white flex items-center justify-center shadow-lg animate-bounce">
                    <span class="text-lg">👑</span>
                </div>
            </div>
            
            <div class="flex flex-col justify-center mb-[-20px]">
                <h1 class="text-3xl font-black text-gray-900 tracking-tight leading-none mb-1">{$user?.name || 'User'}</h1>
                <p class="text-sm font-bold text-gray-400">{$user?.email || ''}</p>
            </div>
        </div>
    </div>

    <main class="mt-28 px-6 space-y-8">
        <!-- Quick Stats -->
        <div class="grid grid-cols-2 gap-4">
            <div class="rounded-3xl bg-white p-5 shadow-sm border border-gray-100">
                <p class="text-[10px] font-black uppercase tracking-wider text-gray-400 mb-1">Total Saldo</p>
                <p class="text-sm font-black text-gray-900">{formatCurrency(totalBalance)}</p>
            </div>
            <div class="rounded-3xl bg-white p-5 shadow-sm border border-gray-100">
                <p class="text-[10px] font-black uppercase tracking-wider text-gray-400 mb-1">Transaksi</p>
                <p class="text-sm font-black text-gray-900">{totalTransactions} Record</p>
            </div>
        </div>

        <!-- Account Settings -->
        <div>
            <h3 class="text-sm font-black text-gray-400 uppercase tracking-widest mb-4 ml-2">Pengaturan Akun</h3>
            <div class="rounded-[32px] bg-white overflow-hidden border border-gray-100 shadow-sm">
                <button 
                    onclick={openInfoModal}
                    class="w-full flex items-center justify-between p-5 hover:bg-gray-50 transition-colors border-b border-gray-50"
                >
                    <div class="flex items-center gap-4">
                        <div class="h-10 w-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                            <User size={20} />
                        </div>
                        <span class="text-sm font-bold text-gray-700">Informasi Pribadi</span>
                    </div>
                    <ChevronRight size={18} class="text-gray-300" />
                </button>
                <button 
                    onclick={() => activeModal = 'wallets'}
                    class="w-full flex items-center justify-between p-5 hover:bg-gray-50 transition-colors border-b border-gray-50"
                >
                    <div class="flex items-center gap-4">
                        <div class="h-10 w-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                            <WalletIcon size={20} />
                        </div>
                        <span class="text-sm font-bold text-gray-700">Metode Pembayaran</span>
                    </div>
                    <ChevronRight size={18} class="text-gray-300" />
                </button>
                <button 
                    onclick={() => activeModal = 'security'}
                    class="w-full flex items-center justify-between p-5 hover:bg-gray-50 transition-colors"
                >
                    <div class="flex items-center gap-4">
                        <div class="h-10 w-10 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center">
                            <ShieldCheck size={20} />
                        </div>
                        <span class="text-sm font-bold text-gray-700">Keamanan</span>
                    </div>
                    <ChevronRight size={18} class="text-gray-300" />
                </button>
            </div>
        </div>

        <!-- App Settings -->
        <div>
            <h3 class="text-sm font-black text-gray-400 uppercase tracking-widest mb-4 ml-2">Aplikasi</h3>
            <div class="rounded-[32px] bg-white overflow-hidden border border-gray-100 shadow-sm">
                <button 
                    onclick={() => activeModal = 'reminder'}
                    class="w-full flex items-center justify-between p-5 hover:bg-gray-50 transition-colors border-b border-gray-50"
                >
                    <div class="flex items-center gap-4">
                        <div class="h-10 w-10 rounded-xl bg-yellow-50 text-yellow-600 flex items-center justify-center">
                            <Bell size={20} />
                        </div>
                        <div class="flex flex-col items-start">
                            <span class="text-sm font-bold text-gray-700">Pengingat Harian</span>
                            <span class="text-[10px] font-medium text-gray-400">{reminderEnabled ? `Aktif • ${reminderTime}` : 'Nonaktif'}</span>
                        </div>
                    </div>
                    <ChevronRight size={18} class="text-gray-300" />
                </button>
                <button 
                    onclick={() => activeModal = 'prefs'}
                    class="w-full flex items-center justify-between p-5 hover:bg-gray-50 transition-colors border-b border-gray-50"
                >
                    <div class="flex items-center gap-4">
                        <div class="h-10 w-10 rounded-xl bg-gray-50 text-gray-600 flex items-center justify-center">
                            <Settings size={20} />
                        </div>
                        <span class="text-sm font-bold text-gray-700">Preferensi</span>
                    </div>
                    <ChevronRight size={18} class="text-gray-300" />
                </button>
                <button 
                    onclick={() => activeModal = 'help'}
                    class="w-full flex items-center justify-between p-5 hover:bg-gray-50 transition-colors"
                >
                    <div class="flex items-center gap-4">
                        <div class="h-10 w-10 rounded-xl bg-green-50 text-green-600 flex items-center justify-center">
                            <HelpCircle size={20} />
                        </div>
                        <span class="text-sm font-bold text-gray-700">Pusat Bantuan</span>
                    </div>
                    <ChevronRight size={18} class="text-gray-300" />
                </button>
            </div>
        </div>

        <!-- Logout -->
        <button 
            onclick={handleLogout}
            class="w-full flex items-center justify-center gap-3 rounded-[32px] bg-white p-5 text-red-500 font-black text-sm transition-all hover:bg-red-50 active:scale-95 border border-red-50 shadow-sm"
        >
            <LogOut size={20} />
            Keluar dari Akun
        </button>

        <div class="text-center pb-4">
            <p class="text-[10px] font-bold text-gray-300 uppercase tracking-widest">Duitku App v1.0.0</p>
        </div>
    </main>

    <!-- Modals -->
    {#if activeModal}
        <!-- Backdrop -->
        <!-- svelte-ignore a11y_click_events_have_key_events -->
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <div 
            class="fixed inset-0 bg-black/40 backdrop-blur-sm z-[100] transition-all"
            onclick={() => activeModal = null}
            transition:fade
        ></div>

        <!-- Modal Content -->
        <div 
            class="fixed bottom-0 left-0 right-0 bg-white rounded-t-[40px] z-[101] p-8 max-h-[90vh] overflow-y-auto shadow-2xl"
            transition:fly={{ y: 500, duration: 400 }}
        >
            <div class="flex items-center justify-between mb-8">
                <div class="flex items-center gap-3">
                    <div class="h-10 w-10 rounded-xl bg-[#CCF281]/20 flex items-center justify-center">
                        {#if activeModal === 'info'}<User size={20} class="text-gray-900" />{/if}
                        {#if activeModal === 'wallets'}<WalletIcon size={20} class="text-gray-900" />{/if}
                        {#if activeModal === 'security'}<ShieldCheck size={20} class="text-gray-900" />{/if}
                        {#if activeModal === 'prefs'}<Settings size={20} class="text-gray-900" />{/if}
                        {#if activeModal === 'help'}<HelpCircle size={20} class="text-gray-900" />{/if}
                        {#if activeModal === 'reminder'}<Bell size={20} class="text-gray-900" />{/if}
                    </div>
                    <div>
                        <h2 class="text-xl font-black text-gray-900 tracking-tight">
                            {#if activeModal === 'info'}Informasi Pribadi{/if}
                            {#if activeModal === 'wallets'}Metode Pembayaran{/if}
                            {#if activeModal === 'security'}Keamanan{/if}
                            {#if activeModal === 'prefs'}Preferensi{/if}
                            {#if activeModal === 'help'}Pusat Bantuan{/if}
                            {#if activeModal === 'reminder'}Pengingat Harian{/if}
                        </h2>
                    </div>
                </div>
                <button 
                    onclick={() => activeModal = null}
                    class="h-10 w-10 rounded-full bg-gray-50 flex items-center justify-center text-gray-400 hover:text-gray-900 transition-colors"
                >
                    <X size={20} />
                </button>
            </div>

            {#if activeModal === 'info'}
                <div class="space-y-6">
                    <div class="space-y-2">
                        <label class="text-[10px] font-black uppercase tracking-widest text-gray-400 ml-2" for="name">Nama Lengkap</label>
                        <input 
                            id="name"
                            type="text" 
                            bind:value={newName}
                            placeholder="Masukkan nama Anda"
                            class="w-full rounded-2xl bg-gray-50 border-none p-4 text-sm font-bold focus:ring-2 focus:ring-[#CCF281] transition-all"
                        />
                    </div>
                    <div class="space-y-2">
                        <label class="text-[10px] font-black uppercase tracking-widest text-gray-400 ml-2" for="email">Email</label>
                        <input 
                            id="email"
                            type="email" 
                            value={$user?.email}
                            disabled
                            class="w-full rounded-2xl bg-gray-50 border-none p-4 text-sm font-bold text-gray-400 cursor-not-allowed"
                        />
                        <p class="text-[10px] font-medium text-gray-400 ml-2">Email tidak dapat diubah untuk saat ini</p>
                    </div>
                    <button 
                        onclick={handleUpdateName}
                        disabled={isSaving || !newName || newName === $user?.name}
                        class="w-full rounded-2xl bg-[#CCF281] p-4 text-sm font-black text-gray-900 shadow-lg shadow-[#CCF281]/20 transition-all hover:scale-[1.02] active:scale-95 disabled:opacity-50 disabled:hover:scale-100"
                    >
                        {isSaving ? 'Menyimpan...' : 'Simpan Perubahan'}
                    </button>
                </div>
            {:else if activeModal === 'wallets'}
                <div class="space-y-4">
                    <p class="text-sm text-gray-500 mb-4">Kelola dompet dan sumber dana Anda</p>
                    {#each wallets as wallet}
                        <div class="flex items-center justify-between p-4 rounded-2xl bg-gray-50">
                            <div class="flex items-center gap-3">
                                <div class="h-10 w-10 rounded-xl bg-white flex items-center justify-center shadow-sm">
                                    <WalletIcon size={18} class="text-gray-600" />
                                </div>
                                <div>
                                    <p class="text-sm font-bold text-gray-900">{wallet.name}</p>
                                    <p class="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{wallet.type}</p>
                                </div>
                            </div>
                            <p class="text-sm font-black text-gray-900">{formatCurrency(wallet.balance)}</p>
                        </div>
                    {/each}
                    <button 
                        onclick={() => { activeModal = null; goto('/budgets'); }}
                        class="w-full rounded-2xl border-2 border-dashed border-gray-100 p-4 text-sm font-bold text-gray-400 hover:bg-gray-50 transition-all"
                    >
                        + Tambah Dompet Baru
                    </button>
                </div>
            {:else if activeModal === 'security'}
                <div class="space-y-6">
                    <div class="space-y-2">
                        <label class="text-[10px] font-black uppercase tracking-widest text-gray-400 ml-2" for="oldPass">Password Lama</label>
                        <input 
                            id="oldPass"
                            type="password" 
                            bind:value={oldPassword}
                            placeholder="••••••••"
                            class="w-full rounded-2xl bg-gray-50 border-none p-4 text-sm font-bold focus:ring-2 focus:ring-[#CCF281] transition-all"
                        />
                    </div>
                    <div class="space-y-2">
                        <label class="text-[10px] font-black uppercase tracking-widest text-gray-400 ml-2" for="newPass">Password Baru</label>
                        <input 
                            id="newPass"
                            type="password" 
                            bind:value={newPassword}
                            placeholder="••••••••"
                            class="w-full rounded-2xl bg-gray-50 border-none p-4 text-sm font-bold focus:ring-2 focus:ring-[#CCF281] transition-all"
                        />
                    </div>
                    <div class="space-y-2">
                        <label class="text-[10px] font-black uppercase tracking-widest text-gray-400 ml-2" for="confirmPass">Konfirmasi Password Baru</label>
                        <input 
                            id="confirmPass"
                            type="password" 
                            bind:value={confirmPassword}
                            placeholder="••••••••"
                            class="w-full rounded-2xl bg-gray-50 border-none p-4 text-sm font-bold focus:ring-2 focus:ring-[#CCF281] transition-all"
                        />
                    </div>
                    <button 
                        onclick={handleUpdatePassword}
                        disabled={isSaving || !oldPassword || !newPassword || !confirmPassword}
                        class="w-full rounded-2xl bg-[#CCF281] p-4 text-sm font-black text-gray-900 shadow-lg shadow-[#CCF281]/20 transition-all hover:scale-[1.02] active:scale-95 disabled:opacity-50 disabled:hover:scale-100"
                    >
                        {isSaving ? 'Memperbarui...' : 'Update Password'}
                    </button>
                </div>
            {:else if activeModal === 'prefs'}
                <div class="space-y-6">
                    <div class="p-4 rounded-2xl bg-gray-50 space-y-4">
                        <div class="flex items-center justify-between">
                            <div>
                                <p class="text-sm font-bold text-gray-900">Mata Uang</p>
                                <p class="text-[10px] font-medium text-gray-400">Pilih format mata uang utama</p>
                            </div>
                            <span class="px-3 py-1 bg-white rounded-lg text-xs font-black shadow-sm">IDR (Rp)</span>
                        </div>
                        <div class="flex items-center justify-between">
                            <div>
                                <p class="text-sm font-bold text-gray-900">Tema Aplikasi</p>
                                <p class="text-[10px] font-medium text-gray-400">Ubah tampilan aplikasi</p>
                            </div>
                            <span class="px-3 py-1 bg-white rounded-lg text-xs font-black shadow-sm">Light Mode</span>
                        </div>
                        <div class="flex items-center justify-between">
                            <div>
                                <p class="text-sm font-bold text-gray-900">Bahasa</p>
                                <p class="text-[10px] font-medium text-gray-400">Pilih bahasa aplikasi</p>
                            </div>
                            <span class="px-3 py-1 bg-white rounded-lg text-xs font-black shadow-sm">Indonesia</span>
                        </div>
                    </div>
                    <p class="text-center text-[10px] font-bold text-gray-300 uppercase tracking-widest">Fitur preferensi lainnya segera hadir!</p>
                </div>
            {:else if activeModal === 'help'}
                <div class="space-y-4">
                    <div class="p-4 rounded-2xl bg-gray-50 space-y-2">
                        <p class="text-sm font-bold text-gray-900">Bagaimana cara menambah transaksi?</p>
                        <p class="text-xs text-gray-500 leading-relaxed">Klik tombol (+) di bagian bawah navigasi untuk mulai mencatat pengeluaran atau pemasukan Anda.</p>
                    </div>
                    <div class="p-4 rounded-2xl bg-gray-50 space-y-2">
                        <p class="text-sm font-bold text-gray-900">Apa itu fitur Anggaran?</p>
                        <p class="text-xs text-gray-500 leading-relaxed">Fitur anggaran membantu Anda membatasi pengeluaran per kategori agar keuangan tetap sehat.</p>
                    </div>
                    <div class="p-4 rounded-2xl bg-gray-50 space-y-2">
                        <p class="text-sm font-bold text-gray-900">Butuh bantuan lebih lanjut?</p>
                        <p class="text-xs text-gray-500 leading-relaxed">Hubungi tim dukungan kami melalui email di support@duitku.app</p>
                    </div>
                </div>
            {:else if activeModal === 'reminder'}
                <div class="space-y-8">
                    <div class="p-6 rounded-[32px] bg-gray-50 space-y-6">
                        <div class="flex items-center justify-between">
                            <div class="space-y-1">
                                <p class="text-base font-black text-gray-900">Aktifkan Pengingat</p>
                                <p class="text-xs font-medium text-gray-500">Dapatkan notifikasi untuk mencatat keuangan</p>
                            </div>
                            <!-- Custom Toggle Switch -->
                            <button 
                                onclick={handleToggleReminder}
                                class="w-14 h-8 rounded-full transition-all duration-300 relative {reminderEnabled ? 'bg-[#CCF281]' : 'bg-gray-200'}"
                            >
                                <div class="absolute top-1 left-1 w-6 h-6 rounded-full bg-white shadow-sm transition-all duration-300 {reminderEnabled ? 'translate-x-6' : 'translate-x-0'}"></div>
                            </button>
                        </div>

                        {#if reminderEnabled}
                            <div class="space-y-4 pt-4 border-t border-gray-100" transition:fly={{ y: 20 }}>
                                <div class="space-y-2">
                                    <label class="text-[10px] font-black uppercase tracking-widest text-gray-400 ml-2" for="reminderTime">Waktu Pengingat</label>
                                    <input 
                                        id="reminderTime"
                                        type="time" 
                                        bind:value={reminderTime}
                                        class="w-full rounded-2xl bg-white border-none p-4 text-xl font-black text-center focus:ring-2 focus:ring-[#CCF281] transition-all"
                                    />
                                </div>
                                <button 
                                    onclick={handleUpdateTime}
                                    disabled={isSaving || reminderTime === ($user?.prefs as any)?.reminderTime}
                                    class="w-full rounded-2xl bg-[#CCF281] p-4 text-sm font-black text-gray-900 shadow-lg shadow-[#CCF281]/20 transition-all hover:scale-[1.02] active:scale-95 disabled:opacity-50"
                                >
                                    {isSaving ? 'Menyimpan...' : 'Simpan Jadwal'}
                                </button>
                            </div>
                        {/if}
                    </div>

                    <div class="flex gap-4 p-4 rounded-2xl bg-blue-50/50 items-start">
                        <div class="p-2 rounded-lg bg-blue-100 text-blue-600">
                            <HelpCircle size={16} />
                        </div>
                        <p class="text-[11px] font-medium text-blue-800 leading-relaxed">
                            Kami akan mengirimkan notifikasi setiap hari pada jam yang Anda tentukan agar Anda tidak lupa mencatat transaksi harian.
                        </p>
                    </div>
                </div>
            {/if}
        </div>
    {/if}
</div>
