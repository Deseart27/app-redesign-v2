<script lang="ts">
	import { goto } from '$app/navigation';
	import logo from '$lib/assets/logo.svg';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import { Label } from '$lib/components/ui/label/index.js';
	import * as RadioGroup from '$lib/components/ui/radio-group/index.js';
	import { Badge, type BadgeVariant } from '$lib/components/ui/badge/index.js';
	import { startSession, type DataMode } from '$lib/data/contacts.svelte';
	import { versions, type Version, type VersionStatus } from '$lib/versions';

	const STATUS_BADGES: Record<VersionStatus, { label: string; variant: BadgeVariant }> = {
		'in-progress': { label: 'In progress', variant: 'yellow' },
		ready: { label: 'Validated', variant: 'green' },
		archived: { label: 'Archived', variant: 'red' }
	};

	const MODES: Array<{ value: DataMode; icon: string; title: string; description: string }> = [
		{
			value: 'mock',
			icon: 'groups',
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

	let mode: DataMode = $state('mock');

	function open(version: Version) {
		startSession(mode);
		goto(version.href);
	}
</script>

<main class="flex min-h-screen flex-col items-center bg-grey-50 px-6 py-16">
	<div class="flex w-full max-w-xl flex-col gap-10">
		<header class="flex flex-col items-center gap-4 text-center">
			<img src={logo} alt="FullEnrich" class="size-10" />
			<div class="flex flex-col gap-1.5">
				<h1 class="text-2xl font-semibold text-grey-900">FullEnrich prototype</h1>
				<p class="text-muted-foreground">
					Pick how you want to start your session, then choose a version to explore.
				</p>
			</div>
		</header>

		<section class="flex flex-col gap-3">
			<RadioGroup.Root
				bind:value={() => mode, (value) => (mode = value as DataMode)}
				class="grid grid-cols-2 gap-3"
			>
				{#each MODES as option (option.value)}
					<Label
						class="flex cursor-pointer items-start gap-3 rounded-xl border border-grey-300 bg-white p-4 shadow-2xs transition-colors hover:border-grey-400 has-data-checked:border-brand-600 has-data-checked:bg-brand-50 has-data-checked:ring-1 has-data-checked:ring-brand-600"
					>
						<RadioGroup.Item value={option.value} class="mt-0.5 bg-white" />
						<span class="flex flex-col gap-1">
							<span class="flex items-center gap-1.5 text-sm font-medium text-grey-900">
								{option.title}
							</span>
							<span class="text-sm leading-snug font-normal text-muted-foreground">
								{option.description}
							</span>
						</span>
					</Label>
				{/each}
			</RadioGroup.Root>
		</section>

		<section class="flex flex-col gap-3">
			<h2 class="text-sm font-medium text-grey-700">Choose a version</h2>
			<div class="flex flex-col gap-2">
				{#each versions as version (version.slug)}
					{@const badge = STATUS_BADGES[version.status]}
					<button
						type="button"
						onclick={() => open(version)}
						class="group flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-grey-300 bg-white p-4 text-left shadow-2xs transition-colors hover:border-brand-500 hover:bg-brand-50/50"
					>
						<span class="flex flex-col gap-1">
							<span class="flex items-center gap-2">
								<span class="text-sm font-medium text-grey-900">{version.title}</span>
								<Badge variant={badge.variant} size="sm">{badge.label}</Badge>
							</span>
							<span class="text-sm leading-snug text-muted-foreground">{version.description}</span>
						</span>
						<Icon
							name="arrow_forward"
							class="text-grey-500 transition-transform group-hover:translate-x-0.5 group-hover:text-brand-700"
						/>
					</button>
				{/each}
			</div>
		</section>
	</div>
</main>
