<script lang="ts">
	import { DropdownMenu as DropdownMenuPrimitive } from 'bits-ui';
	import { Icon } from '$lib/components/ui/icon/index.js';
	import { cn } from '$lib/utils.js';

	let {
		ref = $bindable(null),
		class: className,
		inset,
		children,
		...restProps
	}: DropdownMenuPrimitive.SubTriggerProps & {
		inset?: boolean;
	} = $props();
</script>

<DropdownMenuPrimitive.SubTrigger
	bind:ref
	data-slot="dropdown-menu-sub-trigger"
	data-inset={inset}
	class={cn(
		"flex cursor-default items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground not-data-[variant=destructive]:focus:**:not-[[data-color-lock],[data-color-lock]_*,[class*='bg-'],[class*='bg-']_*]:text-accent-foreground data-inset:pl-8 data-[inset]:pl-8 data-open:bg-accent data-open:text-accent-foreground [&_[data-slot=icon]]:pointer-events-none [&_[data-slot=icon]]:[--icon-size:1rem] [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
		className
	)}
	{...restProps}
>
	{@render children?.()}
	<Icon name="chevron_right" class="ml-auto" />
</DropdownMenuPrimitive.SubTrigger>
