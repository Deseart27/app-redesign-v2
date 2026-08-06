<script lang="ts">
	import logo from '$lib/assets/logo.svg';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import {
		ENRICHMENT_CARDS,
		enrichmentHref
	} from '../../(components)/new-enrichment-dialog.svelte';

	let { onSearch }: { onSearch?: (query: string) => void } = $props();

	let query = $state('');

	// Footer chip per card. The contact cards jump straight to the CSV flow;
	// the CRM chip opens the same wizard as the card itself (connect step).
	const CARD_ACTIONS: Record<
		(typeof ENRICHMENT_CARDS)[number]['kind'],
		{ icon: string; label: string; input: 'manual' | 'csv' }
	> = {
		'contact-info': { icon: 'upload', label: 'Upload file', input: 'csv' },
		'reverse-lookup': { icon: 'upload', label: 'Upload file', input: 'csv' },
		crm: { icon: 'power', label: 'Connect HubSpot or Salesforce', input: 'manual' }
	};

	function submit() {
		const trimmed = query.trim();
		if (!trimmed || !onSearch) return;
		onSearch(trimmed);
	}

	function onKeydown(event: KeyboardEvent) {
		// Enter starts the search; Shift+Enter keeps a newline.
		if (event.key !== 'Enter' || event.shiftKey) return;
		event.preventDefault();
		submit();
	}
</script>

<div class="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2.5 px-12 py-6">
	<div
		class="flex w-full max-w-[840px] flex-col items-center gap-8 rounded-[20px] border border-border bg-white px-6 pt-12 pb-6 shadow-[0px_12px_32px_-16px_rgba(3,7,18,0.15)]"
	>
		<header class="flex w-full max-w-[600px] flex-col items-center gap-6">
			<span
				class="flex size-10 items-center justify-center rounded-lg border border-border bg-white shadow-2xs"
			>
				<img src={logo} alt="FullEnrich" class="size-6" />
			</span>
			<div class="flex flex-col gap-1.5 text-center">
				<h1 class="text-xl font-medium text-grey-900 capitalize">
					Find & Enrich your ideal customers
				</h1>
				<p class="text-sm leading-normal font-light text-grey-700">
					Find your ideal customers across our 500M+ people database and<br />
					enrich them with verified numbers, emails & complete B2B profile.
				</p>
			</div>
		</header>

		<div class="flex w-full flex-col items-center gap-8">
			<!-- AI search — Enter starts a fake filter search; Shift+Enter adds a newline. -->
			<div
				class="flex w-full max-w-[560px] flex-col gap-2 rounded-xl border border-brand-500 bg-white px-3 pt-3 pb-2 shadow-[0px_0px_0px_2px_var(--color-brand-200)]"
			>
				<textarea
					rows="2"
					placeholder="Head of Sales in San Francisco..."
					autofocus={true}
					bind:value={query}
					onkeydown={onKeydown}
					class="min-h-12 w-full resize-none text-sm text-grey-900 outline-none placeholder:font-light placeholder:text-grey-500"
				></textarea>
				<footer class="flex items-center justify-between">
					<div class="flex items-center gap-1.5">
						<span
							class="flex size-[18px] items-center justify-center rounded-[4px] border border-brand-100 bg-brand-50"
						>
							<Icon name="assistant" class="text-[12px] text-brand-600" />
						</span>
						<span class="text-xs text-grey-700">AI Search</span>
					</div>
					<div class="flex items-center">
						{#each ['history', 'attachment', 'mic'] as icon (icon)}
							<button
								type="button"
								class="flex size-7 items-center justify-center rounded-md text-grey-500 transition-colors hover:bg-grey-50 hover:text-grey-700"
								aria-label={icon}
							>
								<Icon name={icon} class="text-[16px]" />
							</button>
						{/each}
					</div>
				</footer>
			</div>

			<div class="flex w-full items-center justify-center gap-3">
				<span class="h-px min-w-0 flex-1 bg-grey-200"></span>
				<span class="text-sm font-light text-muted-foreground"
					>Or start with leads you already have</span
				>
				<span class="h-px min-w-0 flex-1 bg-grey-200"></span>
			</div>

			<!-- Enrichment starters — open the new-enrichment dialog in place. -->
			<div class="grid w-full grid-cols-3 gap-3">
				{#each ENRICHMENT_CARDS as card (card.title)}
					{@const action = CARD_ACTIONS[card.kind]}
					<article
						class="group relative flex min-h-32 flex-col items-start gap-3 rounded-xl border border-border bg-white p-4 shadow-xs hover:bg-muted"
					>
						<!-- Stretched link: the whole card opens the wizard dialog. -->
						<a
							href={enrichmentHref(card.kind, 'manual')}
							data-sveltekit-noscroll
							class="absolute inset-0 rounded-xl"
						>
							<span class="sr-only">{card.title}</span>
						</a>
						<span class={`flex size-6 items-center justify-center rounded-sm ${card.chip}`}>
							<!-- Hovering the card hints at the action. -->
							<Icon name={card.icon} class="text-[18px] group-hover:hidden" />
							<Icon name="add" class="hidden text-[18px] group-hover:block" />
						</span>
						{#if card.isNew}
							<span
								class="absolute top-[15px] right-[15px] flex h-5 items-center gap-0.5 rounded-full border border-brand-200 bg-brand-50 px-1.5 text-xs font-medium text-brand-800"
							>
								<Icon name="auto_awesome" class="text-[10px]" />
								New
							</span>
						{/if}
						<div class="flex flex-col gap-1">
							<!-- <span class="text-[11px] font-medium tracking-wide text-grey-500 uppercase">
								{card.type}
							</span> -->
							<h2 class="text-sm font-medium text-grey-900">{card.title}</h2>
							<p class="text-xs leading-relaxed text-grey-700">{card.description}</p>
						</div>
						<a
							href={enrichmentHref(card.kind, action.input)}
							data-sveltekit-noscroll
							class="relative z-10 mt-auto flex h-6 items-center gap-0 rounded-full border border-border bg-white pr-1.5 pl-1 shadow-2xs transition-colors hover:bg-grey-50"
						>
							<span class="flex size-5 items-center justify-center">
								<Icon name={action.icon} class="text-[14px] text-grey-600" />
							</span>
							<span class="text-xs font-medium text-grey-950">{action.label}</span>
						</a>
					</article>
				{/each}
			</div>
		</div>
	</div>
	<span class="h-1 w-19 rounded-full bg-white"></span>
</div>
