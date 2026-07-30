<script lang="ts" module>
	import creditsIcon from '$lib/assets/icons/credits.svg';
	import hubspotIcon from '$lib/assets/icons/hubspot.svg';
	import makeIcon from '$lib/assets/icons/make.svg';
	import mcpIcon from '$lib/assets/icons/mcp.svg';
	import n8nIcon from '$lib/assets/icons/n8n.svg';
	import personalEmailIcon from '$lib/assets/icons/personal-email.svg';
	import phoneIcon from '$lib/assets/icons/phone.svg';
	import workEmailIcon from '$lib/assets/icons/work-email.svg';
	import zapierIcon from '$lib/assets/icons/zapier.svg';

	/* Colorful icons (Figma exports and brand marks) that don't exist in the
	   Material Icons font. They render as <img> but keep the ligature sizing
	   contract: a 1em box driven by font-size, with --icon-size as the
	   parent-provided default. */
	export const customIcons: Record<
		| 'custom-credits'
		| 'custom-hubspot'
		| 'custom-make'
		| 'custom-mcp'
		| 'custom-n8n'
		| 'custom-phone'
		| 'custom-work_email'
		| 'custom-personal_email'
		| 'custom-zapier',
		{ src: string; class?: string }
	> = {
		/* credits.svg has a 20x20 viewBox because the coin's stroke bleeds past
		   its 18px design box; the scale compensates so the coin matches the
		   optical size of the other icons. */
		'custom-credits': { src: creditsIcon, class: 'scale-[1.111]' },
		'custom-hubspot': { src: hubspotIcon },
		'custom-make': { src: makeIcon },
		'custom-mcp': { src: mcpIcon },
		'custom-n8n': { src: n8nIcon },
		'custom-phone': { src: phoneIcon },
		'custom-work_email': { src: workEmailIcon },
		'custom-personal_email': { src: personalEmailIcon },
		'custom-zapier': { src: zapierIcon }
	};

	export type CustomIconName = keyof typeof customIcons;
</script>

<script lang="ts">
	import { cn, type WithElementRef, type WithoutChildren } from '$lib/utils.js';
	import type { HTMLAttributes } from 'svelte/elements';

	let {
		ref = $bindable(null),
		name,
		class: className,
		...restProps
	}: WithoutChildren<WithElementRef<HTMLAttributes<HTMLElement>, HTMLElement>> & {
		/** Material Icons Round ligature name (e.g. "arrow_forward") or a custom icon name */
		name: CustomIconName | (string & {});
	} = $props();

	const custom = $derived(name in customIcons ? customIcons[name as CustomIconName] : undefined);
</script>

{#if custom}
	<!-- text-[length:...] mirrors the ligature sizing model: --icon-size acts as
	     the default while a font-size utility placed directly on the icon
	     (text-xl, text-[18px], ...) still wins through class merging. -->
	<img
		bind:this={ref}
		data-slot="icon"
		src={custom.src}
		alt=""
		aria-hidden="true"
		class={cn(
			'inline-block size-[1em] shrink-0 text-[length:var(--icon-size,1em)] select-none',
			custom.class,
			className
		)}
		{...restProps}
	/>
{:else}
	<!-- aria-hidden: ligature icons are real text and would be announced by screen
	     readers; pair icon-only controls with an sr-only label instead.
	     translate="no": machine translation rewrites ligature text and breaks glyphs. -->
	<span
		bind:this={ref}
		data-slot="icon"
		class={cn('material-icons-round', className)}
		aria-hidden="true"
		translate="no"
		{...restProps}>{name}</span
	>
{/if}
