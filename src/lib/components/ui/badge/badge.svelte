<script lang="ts" module>
	import { type VariantProps, tv } from 'tailwind-variants';

	export const badgeVariants = tv({
		base: 'cursor-default h-6 gap-1 rounded-4xl border border-transparent px-2 py-0.5 text-xs font-medium transition-all has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&>svg]:size-3! [&>[data-slot=icon]]:[--icon-size:0.75rem] focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive group/badge inline-flex w-fit shrink-0 items-center justify-center overflow-hidden whitespace-nowrap transition-colors focus-visible:ring-[3px] [&>svg]:pointer-events-none [&>[data-slot=icon]]:pointer-events-none',
		variants: {
			variant: {
				default: 'border-border text-foreground [a]:hover:bg-muted [a]:hover:text-muted-foreground',
				muted:
					'border-border bg-muted/50 [a]:hover:bg-accent [a]:hover:text-accent-foreground focus-visible:ring-muted dark:focus-visible:ring-muted/40 text-foreground/75 dark:bg-muted',
				purple:
					'border-primary/20 bg-primary/5 [a]:hover:bg-primary/20 focus-visible:ring-primary/20 dark:focus-visible:ring-primary/40 text-primary dark:bg-primary/20',
				pink: 'border-pink-200 bg-pink-50 [a]:hover:bg-pink-100 focus-visible:ring-pink-200 dark:focus-visible:ring-pink-400 text-pink-700 dark:bg-pink-50',
				green:
					'border-green-200 bg-green-50 [a]:hover:bg-green-100 focus-visible:ring-green-200 dark:focus-visible:ring-green-400 text-green-700 dark:bg-green-50',
				blue: 'border-blue-200 bg-blue-50 [a]:hover:bg-blue-100 focus-visible:ring-blue-200 dark:focus-visible:ring-blue-400 text-blue-700 dark:bg-blue/20',
				yellow:
					'border-yellow-200 bg-yellow-50 [a]:hover:bg-yellow-100 focus-visible:ring-yellow-200 dark:focus-visible:ring-yellow-400 text-yellow-700 dark:bg-yellow-50',
				orange:
					'border-orange-200 bg-orange-50 [a]:hover:bg-orange-100 focus-visible:ring-orange-200 dark:focus-visible:ring-orange-400 text-orange-700 dark:bg-orange-50',
				red: 'border-red-200 bg-red-50 [a]:hover:bg-red-100 focus-visible:ring-red-200 dark:focus-visible:ring-red-400 text-red-700 dark:bg-red-50'
			},
			size: {
				default: 'h-6',
				sm: 'h-5',
				lg: 'h-7'
			}
		},
		defaultVariants: {
			variant: 'default'
		}
	});

	export type BadgeVariant = VariantProps<typeof badgeVariants>['variant'];
	export type BadgeSize = VariantProps<typeof badgeVariants>['size'];
</script>

<script lang="ts">
	import type { HTMLAnchorAttributes } from 'svelte/elements';
	import { cn, type WithElementRef } from '$lib/utils.js';

	let {
		ref = $bindable(null),
		href,
		class: className,
		variant = 'default',
		size = 'default',
		children,
		...restProps
	}: WithElementRef<HTMLAnchorAttributes> & {
		variant?: BadgeVariant;
		size?: BadgeSize;
	} = $props();
</script>

<svelte:element
	this={href ? 'a' : 'span'}
	bind:this={ref}
	data-slot="badge"
	{href}
	class={cn(badgeVariants({ variant, size }), className)}
	{...restProps}
>
	{@render children?.()}
</svelte:element>
