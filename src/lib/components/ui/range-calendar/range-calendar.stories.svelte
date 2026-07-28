<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { RangeCalendar } from '$lib/components/ui/range-calendar/index.js';
	import { getLocalTimeZone, today } from '@internationalized/date';
	import type { DateRange } from 'bits-ui';

	const { Story } = defineMeta({
		title: 'UI/RangeCalendar',
		tags: ['autodocs']
	});
</script>

<script lang="ts">
	const start = today(getLocalTimeZone());
	const end = start.add({ days: 7 });

	let value = $state<DateRange>({ start, end });
</script>

<Story name="Default">
	{#snippet template()}
		<RangeCalendar bind:value class="rounded-md border shadow-sm" />
	{/snippet}
</Story>
