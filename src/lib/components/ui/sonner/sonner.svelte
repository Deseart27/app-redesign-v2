<script lang="ts">
	import { Toaster as Sonner, type ToasterProps as SonnerProps } from 'svelte-sonner';
	import { mode } from 'mode-watcher';
	import { Icon } from '$lib/components/ui/icon/index.js';
	import { Spinner } from '$lib/components/ui/spinner/index.js';

	let { ...restProps }: SonnerProps = $props();
</script>

<Sonner
	theme={mode.current}
	class="toaster group"
	style="--normal-bg: var(--color-popover); --normal-text: var(--color-popover-foreground); --normal-border: var(--color-border);"
	toastOptions={{
		classes: {
			description: '!text-muted-foreground',
			actionButton:
				'!bg-secondary !text-secondary-foreground !rounded-md !h-7 !px-2.5 !text-xs !font-medium hover:!bg-secondary/90'
		}
	}}
	{...restProps}
>
	{#snippet loadingIcon()}
		<Spinner class="size-4" />
	{/snippet}
	{#snippet successIcon()}
		<Icon name="check_circle" class="text-[16px]" />
	{/snippet}
	{#snippet errorIcon()}
		<Icon name="cancel" class="text-[16px]" />
	{/snippet}
	{#snippet infoIcon()}
		<Icon name="info" class="text-[16px]" />
	{/snippet}
	{#snippet warningIcon()}
		<Icon name="warning" class="text-[16px]" />
	{/snippet}
</Sonner>
