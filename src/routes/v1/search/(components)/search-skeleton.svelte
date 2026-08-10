<!-- Idle-state backdrop: a fake table of shimmering placeholder rows shown
     behind the floating home card, before any filter is applied. -->
<div class="relative flex min-h-0 flex-1 flex-col overflow-clip">
	<div class="flex h-14 shrink-0 items-center border-b border-border px-3">
		<span class="h-3 w-[102px] rounded-lg bg-linear-to-r from-fe-grey-200 to-fe-grey-100 opacity-50"
		></span>
	</div>
	<div class="min-h-0 flex-1 overflow-clip">
		{#each Array.from({ length: 16 }, (_, i) => i) as row (row)}
			<div class="flex h-12 items-center gap-px border-b border-border">
				<span class="flex w-12 shrink-0 items-center justify-center">
					<span class="size-3.5 rounded-[4px] border border-fe-grey-400 bg-white"></span>
				</span>
				{#each Array.from({ length: 7 }, (_, i) => i) as col (col)}
					<span class={`px-3 ${col === 1 ? 'w-[200px]' : 'w-40'} shrink-0`}>
						<span class="block h-3.5 w-full rounded-lg bg-linear-to-r from-fe-grey-200 to-fe-grey-100"
						></span>
					</span>
				{/each}
			</div>
		{/each}
	</div>
	<!-- Fades the fake rows out so the home card reads as the page. -->
	<div class="absolute inset-0 bg-linear-to-b from-white/50 to-white"></div>
</div>
