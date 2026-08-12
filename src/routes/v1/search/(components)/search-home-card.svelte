<script lang="ts">
	import logo from '$lib/assets/logo.svg';
	import * as Card from '$lib/components/ui/card';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import {
		CARD_ACTIONS,
		ENRICHMENT_CARDS,
		enrichmentHref
	} from '../../(components)/new-enrichment-dialog.svelte';

	let { onSearch }: { onSearch?: (query: string) => void } = $props();

	let query = $state('');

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
				<h1 class="text-xl font-medium text-fe-grey-900 capitalize">
					Find & Enrich your ideal customers
				</h1>
				<p class="text-sm leading-normal font-light text-fe-grey-700">
					Find your ideal customers across our 500M+ people database and<br />
					enrich them with verified numbers, emails & complete B2B profile.
				</p>
			</div>
		</header>

		<div class="flex w-full flex-col items-center gap-8">
			<!-- AI search — Enter starts a fake filter search; Shift+Enter adds a newline. -->
			<div
				class="flex w-full max-w-[560px] flex-col gap-2 rounded-xl border border-fe-brand-500 bg-white px-3 pt-3 pb-2 shadow-[0px_0px_0px_2px_var(--color-fe-brand-200)]"
			>
				<textarea
					rows="2"
					placeholder="Head of Sales in San Francisco..."
					autofocus={true}
					bind:value={query}
					onkeydown={onKeydown}
					class="min-h-12 w-full resize-none text-sm text-fe-grey-900 outline-none placeholder:font-light placeholder:text-fe-grey-500"
				></textarea>
				<footer class="flex items-center justify-between">
					<div class="flex items-center gap-1.5">
						<span
							class="flex size-[18px] items-center justify-center rounded-[4px] border border-fe-brand-100 bg-fe-brand-50"
						>
							<Icon name="assistant" class="text-[12px] text-fe-brand-600" />
						</span>
						<span class="text-xs text-fe-grey-700">AI Search</span>
					</div>
					<div class="flex items-center">
						{#each ['history', 'attachment', 'mic'] as icon (icon)}
							<button
								type="button"
								class="flex size-7 items-center justify-center rounded-md text-fe-grey-500 transition-colors hover:bg-fe-grey-50 hover:text-fe-grey-700"
								aria-label={icon}
							>
								<Icon name={icon} class="text-[16px]" />
							</button>
						{/each}
					</div>
				</footer>
			</div>

			<div class="flex w-full items-center justify-center gap-3">
				<span class="h-px min-w-0 flex-1 bg-fe-grey-200"></span>
				<span class="text-sm font-light text-muted-foreground"
					>Or start with leads you already have</span
				>
				<span class="h-px min-w-0 flex-1 bg-fe-grey-200"></span>
			</div>

			<!-- Enrichment starters — open the new-enrichment dialog in place. -->
			<div class="grid w-full grid-cols-3 gap-3">
				{#each ENRICHMENT_CARDS as card (card.title)}
					{@const action = CARD_ACTIONS[card.kind]}
					<!-- The footer chip is a link of its own, so the card can't be an
					     <a> itself (Card.Root href) — it keeps the stretched-link
					     pattern and mirrors the linked card's hover/pressed/focus. -->
					<Card.Root
						class="group relative min-h-32 items-start gap-3 p-4 transition-all hover:bg-muted hover:shadow-lg active:translate-y-px has-[>a:focus-visible]:ring-3 has-[>a:focus-visible]:ring-ring/50"
					>
						<!-- Stretched link: the whole card opens the wizard dialog. -->
						<a
							href={enrichmentHref(card.kind, 'manual')}
							data-sveltekit-noscroll
							class="absolute inset-0 rounded-xl outline-none"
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
								class="absolute top-[15px] right-[15px] flex h-5 items-center gap-0.5 rounded-full border border-fe-brand-200 bg-fe-brand-50 px-1.5 text-xs font-medium text-fe-brand-800"
							>
								<Icon name="auto_awesome" class="text-[10px]" />
								New
							</span>
						{/if}
						<div class="flex flex-col gap-1">
							<!-- <span class="text-[11px] font-medium tracking-wide text-fe-grey-500 uppercase">
								{card.type}
							</span> -->
							<h2 class="text-sm font-medium text-fe-grey-900">{card.title}</h2>
							<p class="text-xs leading-relaxed text-fe-grey-700">{card.description}</p>
						</div>
						<a
							href={enrichmentHref(card.kind, action.input)}
							data-sveltekit-noscroll
							class="relative z-10 mt-auto flex h-6 items-center gap-0 rounded-full border border-border bg-white pr-1.5 pl-1 shadow-2xs transition-colors hover:bg-fe-grey-50"
						>
							<span class="flex size-5 items-center justify-center">
								<Icon name={action.icon} class="text-[14px] text-fe-grey-600" />
							</span>
							<span class="text-xs font-medium text-fe-grey-950">{action.label}</span>
						</a>
					</Card.Root>
				{/each}
			</div>
		</div>
	</div>
	<span class="h-1 w-19 rounded-full bg-white"></span>
</div>
