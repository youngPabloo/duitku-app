<script lang="ts">
	import { account } from '$lib/appwrite';
	import { goto } from '$app/navigation';
	import { user } from '$lib/stores/auth';
	import { ID } from 'appwrite';
	import { notifications } from '$lib/stores/notifications.svelte';
	import DuitkuLogo from '$lib/assets/Duitku.svg';
	import UserIcon from 'lucide-svelte/icons/user';
	import Mail from 'lucide-svelte/icons/mail';
	import Lock from 'lucide-svelte/icons/lock';
	import Eye from 'lucide-svelte/icons/eye';
	import EyeOff from 'lucide-svelte/icons/eye-off';
	import ArrowRight from 'lucide-svelte/icons/arrow-right';

	let name = $state('');
	let email = $state('');
	let password = $state('');
	let error = $state('');
	let isLoading = $state(false);
	let showPassword = $state(false);

	async function register(e: Event) {
		e.preventDefault();
		isLoading = true;
		error = '';
		try {
			await account.create(ID.unique(), email, password, name);
			await account.createEmailPasswordSession(email, password);
			const u = await account.get();
			user.set(u);
			notifications.add({
				title: 'Pendaftaran Berhasil!',
				message: `Selamat bergabung, ${name}! Mari mulai kelola keuangan Anda.`,
				type: 'success'
			});
			goto('/');
		} catch (err: any) {
			error = err.message;
			notifications.add({
				title: 'Pendaftaran Gagal',
				message: err.message,
				type: 'error'
			});
		} finally {
			isLoading = false;
		}
	}
</script>

<div class="flex min-h-screen flex-col items-center justify-center bg-[#F8FAFC] p-4 sm:p-6">
	<div class="w-full max-w-[400px]">
		<!-- Logo Section -->
		<div class="mb-10 flex flex-col items-center">
			<div class="mb-4 flex h-20 w-20 items-center justify-center rounded-2xl bg-white p-4 shadow-sm ring-1 ring-gray-100">
				<img src={DuitkuLogo} alt="Duitku Logo" class="h-full w-full object-contain" />
			</div>
			<h1 class="text-3xl font-bold tracking-tight text-gray-900">Buat Akun</h1>
			<p class="mt-2 text-center text-gray-500">Mulai langkah pertama menuju kebebasan finansial.</p>
		</div>

		<!-- Register Card -->
		<div class="rounded-3xl bg-white p-8 shadow-xl shadow-gray-200/50 ring-1 ring-gray-100">
			{#if error}
				<div class="mb-6 flex items-center gap-3 rounded-2xl bg-red-50 p-4 text-sm text-red-600 ring-1 ring-red-100">
					<span class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-red-100 text-[10px] font-bold">!</span>
					<p>{error}</p>
				</div>
			{/if}

			<form onsubmit={register} class="space-y-5">
				<div>
					<label for="name" class="mb-2 block text-sm font-semibold text-gray-700">Nama Lengkap</label>
					<div class="relative">
						<div class="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-gray-400">
							<UserIcon size={18} />
						</div>
						<input
							id="name"
							type="text"
							bind:value={name}
							placeholder="Masukkan nama Anda"
							class="block w-full rounded-2xl border-0 bg-gray-50 py-3.5 pl-11 pr-4 text-gray-900 ring-1 ring-inset ring-gray-200 transition-all placeholder:text-gray-400 focus:bg-white focus:ring-2 focus:ring-inset focus:ring-[#CCF281] sm:text-sm"
							required
						/>
					</div>
				</div>

				<div>
					<label for="email" class="mb-2 block text-sm font-semibold text-gray-700">Alamat Email</label>
					<div class="relative">
						<div class="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-gray-400">
							<Mail size={18} />
						</div>
						<input
							id="email"
							type="email"
							bind:value={email}
							placeholder="nama@email.com"
							class="block w-full rounded-2xl border-0 bg-gray-50 py-3.5 pl-11 pr-4 text-gray-900 ring-1 ring-inset ring-gray-200 transition-all placeholder:text-gray-400 focus:bg-white focus:ring-2 focus:ring-inset focus:ring-[#CCF281] sm:text-sm"
							required
						/>
					</div>
				</div>

				<div>
					<label for="password" class="mb-2 block text-sm font-semibold text-gray-700">Kata Sandi</label>
					<div class="relative">
						<div class="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-gray-400">
							<Lock size={18} />
						</div>
						<input
							id="password"
							type={showPassword ? 'text' : 'password'}
							bind:value={password}
							placeholder="Minimal 8 karakter"
							class="block w-full rounded-2xl border-0 bg-gray-50 py-3.5 pl-11 pr-12 text-gray-900 ring-1 ring-inset ring-gray-200 transition-all placeholder:text-gray-400 focus:bg-white focus:ring-2 focus:ring-inset focus:ring-[#CCF281] sm:text-sm"
							required
						/>
						<button
							type="button"
							onclick={() => (showPassword = !showPassword)}
							class="absolute inset-y-0 right-0 flex items-center pr-4 text-gray-400 hover:text-gray-600"
						>
							{#if showPassword}
								<EyeOff size={18} />
							{:else}
								<Eye size={18} />
							{/if}
						</button>
					</div>
				</div>

				<button
					type="submit"
					disabled={isLoading}
					class="group relative flex w-full items-center justify-center rounded-2xl bg-[#CCF281] py-4 text-sm font-bold text-black shadow-lg shadow-[#CCF281]/20 transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-70"
				>
					{#if isLoading}
						<div class="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-black border-t-transparent"></div>
						Memproses...
					{:else}
						Daftar Sekarang
						<ArrowRight size={18} class="ml-2 transition-transform group-hover:translate-x-1" />
					{/if}
				</button>
			</form>

			<div class="mt-8 flex flex-col items-center gap-4">
				<p class="text-sm text-gray-500">
					Sudah punya akun?
					<a href="/login" class="font-bold text-black underline decoration-[#CCF281] decoration-2 underline-offset-4">
						Masuk di Sini
					</a>
				</p>
			</div>
		</div>

		<!-- Footer Info -->
		<p class="mt-8 text-center text-xs text-gray-400">
			&copy; 2026 Duitku App. Seluruh hak cipta dilindungi.
		</p>
	</div>
</div>

