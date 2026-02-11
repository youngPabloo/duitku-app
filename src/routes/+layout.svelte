<script lang="ts">
	import '../app.css';
	import favicon from '$lib/assets/Duitku.svg';
	import { onMount } from 'svelte';
	import { initAuth, user } from '$lib/stores/auth';
	import { notifications } from '$lib/stores/notifications.svelte';
	import NotificationCenter from '$lib/components/NotificationCenter.svelte';
	import Sidebar from '$lib/components/Sidebar.svelte';
	import { page } from '$app/stores';
	import Home from 'lucide-svelte/icons/home';
	import BarChart2 from 'lucide-svelte/icons/bar-chart-2';
	import Plus from 'lucide-svelte/icons/plus';
	import Wallet from 'lucide-svelte/icons/wallet';
	import User from 'lucide-svelte/icons/user';

	let { children } = $props();

	onMount(() => {
		initAuth();

		// Reminder check interval
		const interval = setInterval(() => {
			const prefs = $user?.prefs as any;
			if (!prefs || !prefs.reminderEnabled) return;

			const now = new Date();
			const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
			const reminderTime = prefs.reminderTime;

			if (currentTime === reminderTime) {
				const lastShown = localStorage.getItem('lastReminderShown');
				const today = now.toDateString();

				if (lastShown !== today) {
					notifications.add({
						title: 'Waktunya Mencatat!',
						message: `Halo ${$user?.name || 'Sobat Duitku'}, saatnya mencatat keuanganmu hari ini agar tetap terkontrol! 💸`,
						type: 'info'
					});
					notifications.isOpen = true;
					localStorage.setItem('lastReminderShown', today);
				}
			}
		}, 30000); // Check every 30 seconds

		return () => clearInterval(interval);
	});

	const navItems = [
		{ icon: Home, label: 'Home', href: '/' },
		{ icon: BarChart2, label: 'Statistic', href: '/statistics' },
		{ icon: Plus, label: 'Add', href: '/add', isSpecial: true },
		{ icon: Wallet, label: 'Budgets', href: '/budgets' },
		{ icon: User, label: 'Profile', href: '/profile' }
	];
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<div class="flex min-h-screen flex-col bg-gray-50">
	<NotificationCenter bind:isOpen={notifications.isOpen} />
	<Sidebar />
	<main class="flex-1 pb-24">
		{@render children()}
	</main>

	{#if $user}
		<nav class="fixed bottom-0 left-0 right-0 z-50 border-t border-gray-200 bg-white pb-safe">
			<div class="flex h-16 items-center justify-around px-2">
				{#each navItems as item}
					{#if item.isSpecial}
						<a
							href={item.href}
							aria-label={item.label}
							class="relative -top-5 flex h-14 w-14 items-center justify-center rounded-full bg-[#CCF281] text-black shadow-lg transition-transform hover:scale-105"
						>
							<item.icon size={28} strokeWidth={2.5} />
						</a>
					{:else}
						<a
							href={item.href}
							class="flex flex-col items-center justify-center space-y-1 text-xs font-medium transition-colors hover:text-black {$page.url.pathname === item.href ? 'text-black' : 'text-gray-400'}"
						>
							<item.icon size={24} strokeWidth={2} />
							<span>{item.label}</span>
						</a>
					{/if}
				{/each}
			</div>
		</nav>
	{/if}
</div>

<style>
	/* Safe area padding for iPhones with home indicator */
	.pb-safe {
		padding-bottom: env(safe-area-inset-bottom, 20px);
	}
</style>
