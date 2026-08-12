<script lang="ts">
	import type { HTMLAnchorAttributes, HTMLAttributes } from 'svelte/elements';
	import { cn, type WithElementRef } from '$lib/utils.js';

	let {
		ref = $bindable(null),
		class: className,
		children,
		size = 'default',
		href,
		...restProps
	}: WithElementRef<HTMLAttributes<HTMLElement>> & {
		size?: 'default' | 'sm';
		href?: HTMLAnchorAttributes['href'];
	} = $props();
</script>

<svelte:element
	this={href ? 'a' : 'div'}
	bind:this={ref}
	{href}
	data-slot="card"
	data-size={size}
	class={cn(
		'group/card flex flex-col gap-(--card-spacing) overflow-hidden rounded-xl bg-card py-(--card-spacing) text-sm text-card-foreground shadow-xs ring-1 ring-foreground/10 [--card-spacing:--spacing(6)] has-[>img:first-child]:pt-0 data-[size=sm]:[--card-spacing:--spacing(4)] *:[img:first-child]:rounded-t-xl *:[img:last-child]:rounded-b-xl',
		href &&
			'transition-all outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 active:translate-y-px',
		className
	)}
	{...restProps}
>
	{@render children?.()}
</svelte:element>
