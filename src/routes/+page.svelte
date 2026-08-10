<script lang="ts">
	import { goto } from '$app/navigation';
	import logo from '$lib/assets/logo.svg';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import { startSession, type DataMode } from '$lib/data/contacts.svelte';
	import { versions } from '$lib/versions';

	const MODES: Array<{ value: DataMode; icon: string; title: string; description: string }> = [
		{
			value: 'mock',
			icon: 'group',
			title: 'Start with mock data',
			description: 'Join a live workspace with existing lists and enrichments to play with.'
		},
		{
			value: 'scratch',
			icon: 'add_circle',
			title: 'Start from scratch',
			description: 'Join an empty workspace with no leads or enrichments.'
		}
	];

	function open(mode: DataMode) {
		startSession(mode);
		goto(versions[versions.length - 1].href);
	}
</script>

<main class="flex min-h-screen flex-col items-center justify-center bg-background px-6 py-16">
	<div class="flex w-full max-w-xl flex-col gap-10">
		<header class="flex flex-col items-center gap-4 text-center">
			<img src={logo} alt="FullEnrich" class="size-10" />
			<div class="flex flex-col gap-1.5">
				<h1 class="text-2xl font-semibold text-fe-grey-900">FullEnrich v2 Prototype</h1>
				<p class="font-light text-muted-foreground">Pick how you want to start your session.</p>
			</div>
		</header>

		<section class="grid grid-cols-2 gap-3">
			{#each MODES as option (option.value)}
				<button
					type="button"
					onclick={() => open(option.value)}
					class="group flex cursor-pointer flex-col gap-3 rounded-xl border bg-white p-4 text-left shadow-2xs transition-colors hover:border-fe-brand-300 hover:bg-fe-brand-50/50"
				>
					<span
						class="flex size-8 items-center justify-center rounded-lg bg-fe-grey-100 text-fe-grey-600 transition-colors group-hover:bg-fe-brand-100 group-hover:text-fe-brand-700"
					>
						<Icon name={option.icon} class="text-[18px]" />
					</span>
					<span class="flex flex-col gap-1">
						<span class="flex items-center gap-1.5 text-sm font-medium text-fe-grey-900">
							{option.title}
							<Icon
								name="arrow_forward"
								class="text-[16px] text-fe-grey-500 transition-transform group-hover:translate-x-0.5 group-hover:text-fe-brand-700"
							/>
						</span>
						<span class="text-sm leading-snug font-normal text-muted-foreground">
							{option.description}
						</span>
					</span>
				</button>
			{/each}
		</section>
	</div>
</main>
