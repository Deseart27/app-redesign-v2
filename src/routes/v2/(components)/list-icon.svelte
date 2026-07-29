<script lang="ts">
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import { LIST_COLORS, type ListColor } from '$lib/data/contacts.svelte';
	import { cn } from '$lib/utils';

	let {
		icon,
		color,
		class: className
	}: { icon: string; color?: ListColor; class?: string } = $props();
</script>

<!-- data-color-lock keeps dropdown items from recoloring the chip on hover. -->
<span
	data-color-lock
	class={cn(
		'flex size-5 shrink-0 items-center justify-center rounded-[4px]',
		color && LIST_COLORS[color].chip,
		className
	)}
>
	<Icon name={icon} class="text-[16px]" />
</span>
