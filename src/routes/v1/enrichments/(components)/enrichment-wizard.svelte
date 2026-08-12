<script lang="ts" module>
	/** Wizard-startable job types — CRM is not, it only exists as a teaser. */
	export type WizardKind = 'contact-info' | 'reverse-lookup';

	export type Step = 'type' | 'input' | 'mapping' | 'configure';

	/** Indicator labels, exported for hosts rendering the steps themselves. */
	export const STEP_LABELS: Record<Step, string> = {
		type: 'Type',
		input: 'Add people',
		mapping: 'Map columns',
		configure: 'Configure enrichment'
	};
</script>

<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { cubicOut } from 'svelte/easing';
	import { SvelteSet } from 'svelte/reactivity';
	import { fly } from 'svelte/transition';
	import Badge from '$lib/components/ui/badge/badge.svelte';
	import * as Breadcrumb from '$lib/components/ui/breadcrumb';
	import Button from '$lib/components/ui/button/button.svelte';
	import Checkbox from '$lib/components/ui/checkbox/checkbox.svelte';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import Input from '$lib/components/ui/input/input.svelte';
	import {
		createList,
		saveEnrichmentLead,
		startContactsEnrichment,
		startReverseLookup,
		type EnrichmentJob
	} from '$lib/data/contacts.svelte';
	import { cn } from '$lib/utils';
	import { ENRICH_FIELDS, type EnrichField } from '../../(components)/enrich-fields';
	import { gotoJobLeads } from '../../(components)/enrichments-state.svelte';
	import { newListDraft } from '../../(components)/new-list-form.svelte';
	import { typeChip } from '../../(components)/prototype-settings.svelte';
	import { guessColumn, parseCsv, type ParsedCsv } from './csv';
	import ListSelect, { NEW_LIST_ID } from './list-select.svelte';

	/**
	 * The new-enrichment flow: type → input (manual rows / CSV upload) →
	 * column mapping (CSV only) → configure (fields + list) → start.
	 * When `initialKind` is given the type step is skipped — the caller
	 * already made that choice (e.g. via the starter cards).
	 */
	let {
		initialKind = null,
		initialInputMode = 'manual',
		framed = false,
		onExit,
		onStarted
	}: {
		/** Skips the type step and starts on input for this job type. */
		initialKind?: WizardKind | null;
		/** Input tab preselected when the wizard opens. */
		initialInputMode?: 'manual' | 'csv';
		/**
		 * Bordered fixed header/footer bars with a scrollable middle — used by
		 * the dialog. Off by default: flat rows on the host's card (inline
		 * pages).
		 */
		framed?: boolean;
		/** Called when backing out of the first visible step. */
		onExit?: () => void;
		/** Called once the job is running (after the toast fires). */
		onStarted?: (job: EnrichmentJob) => void;
	} = $props();

	// `kind` and `inputMode` follow their props (the host's cards and Upload
	// chip update the URL), yet stay locally assignable: writable deriveds
	// keep local assignments until the prop itself changes again.
	let kind = $derived(initialKind ?? 'contact-info');
	let inputMode = $derived(initialInputMode);
	// Re-derives back to the first step whenever the host switches the type
	// or the input tab from the outside; in-wizard navigation assigns over it.
	let step = $derived.by<Step>(() => {
		void initialInputMode;
		return initialKind ? 'input' : 'type';
	});

	// ---- Step 1: type ------------------------------------------------------

	const TYPE_CARDS: Array<{
		kind: WizardKind | 'crm';
		label: string;
		description: string;
		icon: string;
		chip: string;
	}> = [
		{
			kind: 'contact-info',
			label: 'Contact enrichment',
			description: 'Find mobile numbers and emails for a list of people.',
			icon: 'auto_awesome',
			get chip() {
				return typeChip('bg-fe-brand-100');
			}
		},
		{
			kind: 'reverse-lookup',
			label: 'Reverse email lookup',
			description: 'Find out who is behind a list of email addresses.',
			icon: 'person_search',
			get chip() {
				return typeChip('bg-pink-100');
			}
		},
		{
			kind: 'crm',
			label: 'CRM enrichment',
			description: 'Enrich records straight from your HubSpot or Salesforce.',
			icon: 'sync',
			get chip() {
				return typeChip('bg-blue-100');
			}
		}
	];

	function chooseKind(next: WizardKind) {
		// `checkedFields` and `mapping` re-derive from the kind on their own.
		kind = next;
		step = 'input';
	}

	// ---- Step 2: input (manual rows or CSV upload) -------------------------

	let people = $state<Array<{ name: string; company: string }>>([{ name: '', company: '' }]);
	let emails = $state<string[]>(['']);

	let csv = $state<ParsedCsv | null>(null);
	let csvError = $state('');
	/** Wizard field id → CSV column index. Guesses are re-derived whenever the
	 * file or the kind changes; the user's tweaks mutate the reactive object. */
	let mapping = $derived.by(() => {
		const parsed = csv;
		let guesses = $state<Record<string, number | null>>(
			parsed
				? Object.fromEntries(
						MAP_FIELDS[kind].map((field) => [field.id, guessColumn(parsed.headers, field.guess)])
					)
				: {}
		);
		return guesses;
	});

	// The first manual column takes a full name or a LinkedIn profile URL.
	// URLs are submitted as the lead's social URL; the profile slug stands in
	// as the name (in the real product the profile resolves the identity).
	const LINKEDIN_URL = /(?:https?:\/\/)?(?:[\w-]+\.)?linkedin\.com\/in\/([\w%-]+)/i;

	function isLinkedinUrl(value: string): boolean {
		return LINKEDIN_URL.test(value);
	}

	function nameFromLinkedinUrl(url: string): string {
		const slug = url.match(LINKEDIN_URL)?.[1] ?? '';
		const words = slug
			.replace(/%[0-9a-f]{2}/gi, ' ')
			.split(/[-_.\s]+/)
			.filter((word) => word !== '' && !/^\d+$/.test(word));
		const name = words.map((word) => word[0].toUpperCase() + word.slice(1)).join(' ');
		return name || url;
	}

	// The name field's placeholder rotates between the two accepted formats.
	// Native placeholders can't animate, so an overlay stands in while the
	// field is empty (see the input step's markup).
	const NAME_PLACEHOLDERS = ['Jane Doe', 'linkedin.com/in/janedoe'];
	let placeholderIndex = $state(0);
	$effect(() => {
		const timer = setInterval(() => {
			placeholderIndex = (placeholderIndex + 1) % NAME_PLACEHOLDERS.length;
		}, 2000);
		return () => clearInterval(timer);
	});

	const manualPeople = $derived(
		people
			.map((row) => {
				const name = row.name.trim();
				const company = row.company.trim();
				if (isLinkedinUrl(name)) {
					return {
						name: nameFromLinkedinUrl(name),
						company,
						socialUrl: /^https?:\/\//i.test(name) ? name : `https://${name}`
					};
				}
				return { name, company };
			})
			.filter((row) => row.name !== '')
	);
	const manualEmails = $derived(
		emails.map((email) => email.trim()).filter((email) => email.includes('@'))
	);

	async function onFilePicked(file: File | undefined) {
		if (!file) return;
		csvError = '';
		const { headers, rows } = parseCsv(await file.text());
		if (headers.length === 0 || rows.length === 0) {
			csvError = 'This file looks empty — it needs a header row plus at least one data row.';
			return;
		}
		csv = { fileName: file.name, headers, rows };
		step = 'mapping';
	}

	// ---- Step 3: mapping (CSV only) -----------------------------------------

	const MAP_FIELDS: Record<WizardKind, Array<{ id: string; label: string; guess: RegExp[] }>> = {
		'contact-info': [
			{ id: 'fullName', label: 'Full name', guess: [/^(full[\s_-]?)?name$/i] },
			{ id: 'firstName', label: 'First name', guess: [/first[\s_-]?name/i] },
			{ id: 'lastName', label: 'Last name', guess: [/last[\s_-]?name|surname/i] },
			{ id: 'company', label: 'Company', guess: [/company|organi[sz]ation|account/i] },
			{ id: 'socialUrl', label: 'LinkedIn URL', guess: [/linkedin|social|profile/i] }
		],
		'reverse-lookup': [{ id: 'email', label: 'Email', guess: [/e-?mail/i] }]
	};

	function cell(row: string[], fieldId: string): string {
		const index = mapping[fieldId];
		return index == null ? '' : (row[index] ?? '').trim();
	}

	const csvPeople = $derived.by(() => {
		if (!csv) return [];
		return csv.rows
			.map((row) => {
				const full = cell(row, 'fullName');
				const name = full || `${cell(row, 'firstName')} ${cell(row, 'lastName')}`.trim();
				return {
					name,
					company: cell(row, 'company'),
					jobTitle: cell(row, 'jobTitle'),
					socialUrl: cell(row, 'socialUrl')
				};
			})
			.filter((person) => person.name !== '');
	});
	const csvEmails = $derived.by(() => {
		if (!csv) return [];
		return csv.rows.map((row) => cell(row, 'email')).filter((email) => email.includes('@'));
	});

	const mappingValid = $derived(
		kind === 'reverse-lookup'
			? mapping.email != null
			: mapping.fullName != null || (mapping.firstName != null && mapping.lastName != null)
	);

	// ---- Step 4: configure --------------------------------------------------

	// Defaults per kind — the set is recreated when the type changes (fields
	// reset to that kind's defaults), while individual toggles mutate it.
	let checkedFields = $derived(
		new SvelteSet<EnrichField>(kind === 'reverse-lookup' ? [] : ['mobileNumber', 'workEmail'])
	);
	let selectedListId = $state<string | null>(null);
	let draft = $state(newListDraft());

	// Reverse lookups: the work email is the input, so only the rest is optional.
	const toggleableFields = $derived(
		kind === 'reverse-lookup'
			? ENRICH_FIELDS.filter((field) => field.key !== 'workEmail')
			: ENRICH_FIELDS
	);

	function toggleField(key: EnrichField) {
		if (checkedFields.has(key)) checkedFields.delete(key);
		else checkedFields.add(key);
	}

	const inputCount = $derived(
		kind === 'reverse-lookup'
			? (inputMode === 'csv' ? csvEmails : manualEmails).length
			: (inputMode === 'csv' ? csvPeople : manualPeople).length
	);

	// Reverse lookups cost 1 credit per resolved identity on top of extras.
	const creditsPerPerson = $derived(
		(kind === 'reverse-lookup' ? 1 : 0) +
			ENRICH_FIELDS.filter(
				(field) => checkedFields.has(field.key) && toggleableFields.includes(field)
			).reduce((sum, field) => sum + field.credits, 0)
	);

	const canStart = $derived(
		inputCount > 0 && (kind === 'reverse-lookup' || checkedFields.size > 0)
	);

	function start() {
		const listId =
			selectedListId === NEW_LIST_ID
				? createList('people', draft).id
				: (selectedListId ?? undefined);
		const source = inputMode === 'csv' ? 'CSV upload' : 'Manual';
		let job: EnrichmentJob;
		if (kind === 'reverse-lookup') {
			const batch = inputMode === 'csv' ? csvEmails : manualEmails;
			job = startReverseLookup(
				batch,
				[...checkedFields].filter((field) => field !== 'workEmail'),
				source,
				listId
			);
		} else {
			const batch = (inputMode === 'csv' ? csvPeople : manualPeople).map(saveEnrichmentLead);
			job = startContactsEnrichment(batch, [...checkedFields], source, listId);
		}
		toast.success(`Enrichment started on ${inputCount} ${inputCount === 1 ? 'contact' : 'contacts'}`, {
			description: 'It can take a few minutes to complete.',
			action: {
				label: 'View in Contacts',
				onClick: () => gotoJobLeads(job)
			}
		});
		onStarted?.(job);
	}

	// ---- Step indicator ------------------------------------------------------

	const steps = $derived.by<Step[]>(() => {
		const base: Step[] =
			inputMode === 'csv' && step !== 'type'
				? ['input', 'mapping', 'configure']
				: ['input', 'configure'];
		return initialKind ? base : ['type', ...base];
	});
</script>

<div class="flex h-full w-full flex-col">
	<!-- Steps row — a fixed bordered bar when framed (dialog), otherwise flat
	     on the same card as the content. The host's close button (e.g. the
	     dialog's) sits over its right side; ours only shows when onExit is
	     passed. -->
	<header
		class={cn(
			'flex shrink-0 items-center justify-between gap-2 px-5',
			framed ? 'h-12 border-b border-border' : 'pt-5'
		)}
	>
		<Breadcrumb.Root>
			<Breadcrumb.List>
				{#each steps as candidate, index (candidate)}
					{@const currentIndex = steps.indexOf(step)}
					{#if index > 0}
						<Breadcrumb.Separator />
					{/if}
					<Breadcrumb.Item>
						{#if step === candidate}
							<Breadcrumb.Page class="font-medium">{STEP_LABELS[candidate]}</Breadcrumb.Page>
						{:else if index < currentIndex}
							<!-- Completed steps navigate back — entered data is kept. -->
							<button
								type="button"
								class="cursor-pointer text-fe-grey-700 transition-colors hover:text-foreground"
								onclick={() => (step = candidate)}
							>
								{STEP_LABELS[candidate]}
							</button>
						{:else}
							<span>{STEP_LABELS[candidate]}</span>
						{/if}
					</Breadcrumb.Item>
				{/each}
			</Breadcrumb.List>
		</Breadcrumb.Root>
		{#if onExit}
			<Button variant="ghost" size="icon-sm" aria-label="Cancel enrichment" onclick={onExit}>
				<Icon name="close" class="text-[18px] text-fe-grey-600" />
			</Button>
		{/if}
	</header>

	<div class="flex flex-1 flex-col gap-6 overflow-y-auto p-5">
		{#if step === 'type'}
			<div class="flex flex-col gap-3">
				<h2 class="text-sm font-medium text-fe-grey-900">What do you want to enrich?</h2>
				{#each TYPE_CARDS as card (card.kind)}
					{@const disabled = card.kind === 'crm'}
					<button
						type="button"
						{disabled}
						class={cn(
							'flex items-center gap-3 rounded-lg border border-border p-4 text-left transition-colors',
							disabled
								? 'cursor-not-allowed opacity-60'
								: 'cursor-pointer hover:border-fe-grey-400 hover:bg-fe-grey-50'
						)}
						onclick={() => {
							if (!disabled) chooseKind(card.kind as WizardKind);
						}}
					>
						<span
							class={cn('flex size-9 shrink-0 items-center justify-center rounded-lg', card.chip)}
						>
							<Icon name={card.icon} class="text-[18px]" />
						</span>
						<span class="flex min-w-0 flex-col">
							<span class="flex items-center gap-2 text-sm font-medium text-fe-grey-950">
								{card.label}
								{#if disabled}
									<Badge size="sm" variant="muted">Coming soon</Badge>
								{/if}
							</span>
							<span class="text-sm text-fe-grey-600">{card.description}</span>
						</span>
						{#if !disabled}
							<Icon name="chevron_right" class="ml-auto text-[18px] text-fe-grey-400" />
						{/if}
					</button>
				{/each}
			</div>
		{:else if step === 'input'}
			<div class="flex flex-col gap-4">
				<!-- <h2 class="text-sm font-medium text-fe-grey-900">
					{kind === 'reverse-lookup' ? 'Emails to look up' : 'People to enrich'}
				</h2> -->

				<!-- Manual / CSV toggle -->
				<div class="flex w-fit items-center gap-1 rounded-lg bg-fe-grey-100 p-1">
					{#each [{ id: 'manual', label: 'Enter manually', icon: 'edit' }, { id: 'csv', label: 'CSV or XSLX file', icon: 'upload_file' }] as mode (mode.id)}
						<button
							type="button"
							class={cn(
								'flex h-7 cursor-pointer items-center gap-1.5 rounded-md px-3 text-sm transition-colors',
								inputMode === mode.id
									? 'bg-white font-medium text-fe-grey-950 shadow-xs'
									: 'text-fe-grey-600 hover:text-fe-grey-900'
							)}
							onclick={() => (inputMode = mode.id as 'manual' | 'csv')}
						>
							<Icon name={mode.icon} class="text-[14px]" />
							{mode.label}
						</button>
					{/each}
				</div>

				{#if inputMode === 'manual'}
					{#if kind === 'reverse-lookup'}
						<div class="flex flex-col gap-2">
							{#each emails as _, index (index)}
								<div class="flex items-center gap-2">
									<Input type="email" placeholder="jane.doe@acme.com" bind:value={emails[index]} />
									<Button
										variant="ghost"
										size="icon-sm"
										aria-label="Remove email"
										disabled={emails.length === 1}
										onclick={() => emails.splice(index, 1)}
									>
										<Icon name="remove" class="text-[16px] text-fe-grey-600" />
									</Button>
								</div>
							{/each}
							<Button variant="ghost" size="sm" class="w-fit" onclick={() => emails.push('')}>
								<Icon name="add" class="text-[16px]" />
								Add email
							</Button>
						</div>
					{:else}
						<div class="flex flex-col gap-2">
							<div class="grid grid-cols-[1fr_1fr_32px] gap-2 px-1 text-xs text-fe-grey-600">
								<span> Name or LinkedIn URL </span>
								<span>
									Company <span class="text-fe-grey-500">· optional for LinkedIn URLs</span>
								</span>
								<span></span>
							</div>
							{#each people as _, index (index)}
								<div class="grid grid-cols-[1fr_1fr_32px] items-center gap-2">
									<div class="relative min-w-0">
										<Input aria-label="Full name or LinkedIn URL" bind:value={people[index].name} />
										{#if people[index].name === ''}
											<div
												class="pointer-events-none absolute inset-0 grid items-center overflow-hidden px-2.5"
												aria-hidden="true"
											>
												{#key placeholderIndex}
													<span
														class="col-start-1 row-start-1 truncate text-base text-muted-foreground md:text-sm"
														in:fly={{ y: 12, duration: 250, easing: cubicOut }}
														out:fly={{ y: -12, duration: 250, easing: cubicOut }}
													>
														{NAME_PLACEHOLDERS[placeholderIndex]}
													</span>
												{/key}
											</div>
										{/if}
									</div>
									<Input
										placeholder={isLinkedinUrl(people[index].name) ? 'Optional' : 'Acme'}
										bind:value={people[index].company}
									/>
									<Button
										variant="ghost"
										size="icon-sm"
										aria-label="Remove person"
										disabled={people.length === 1}
										onclick={() => people.splice(index, 1)}
									>
										<Icon name="remove" class="text-[16px] text-fe-grey-600" />
									</Button>
								</div>
							{/each}
							<Button
								variant="ghost"
								size="sm"
								class="w-fit"
								onclick={() => people.push({ name: '', company: '' })}
							>
								<Icon name="add" class="text-[16px]" />
								Add person
							</Button>
						</div>
					{/if}
				{:else}
					<label
						class="flex cursor-pointer flex-col items-center gap-2 rounded-lg border border-dashed border-fe-grey-300 px-4 py-20 text-center transition-colors hover:border-fe-grey-400 hover:bg-fe-grey-50"
					>
						<Icon name="upload_file" class="text-[24px] text-fe-grey-500" />
						<span class="text-sm font-medium text-fe-grey-900">
							{csv ? csv.fileName : 'Choose a CSV or XSLX file'}
						</span>
						{#if csv}
							<span class="text-xs text-fe-grey-600">
								{csv.rows.length} rows — pick another file to replace it
							</span>
						{:else}
							<span class="text-xs text-fe-grey-600">
								Your file must contain columns for name and company, and/or LinkedIn URL.
							</span>
						{/if}
						<input
							type="file"
							accept=".csv,text/csv"
							class="sr-only"
							onchange={(event) => onFilePicked(event.currentTarget.files?.[0])}
						/>
					</label>
					{#if csvError}
						<p class="text-sm text-red-500">{csvError}</p>
					{/if}
				{/if}
			</div>
		{:else if step === 'mapping' && csv}
			<div class="flex flex-col gap-6">
				<div class="space-y-0.5">
					<h2 class="text-base font-medium text-fe-grey-900">Map your columns</h2>
					<p class="text-sm font-light text-fe-grey-600">
						Tell us which column of “{csv.fileName}” holds what.
					</p>
				</div>

				<div class="flex flex-col gap-2">
					{#each MAP_FIELDS[kind] as field (field.id)}
						<div class="grid grid-cols-[140px_1fr] items-center gap-3">
							<span class="text-sm text-fe-grey-900">{field.label}</span>
							<select
								bind:value={mapping[field.id]}
								class="h-8 w-full cursor-pointer rounded-md border border-border bg-white px-2 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/50"
							>
								<option value={null}>—</option>
								{#each csv.headers as header, index (index)}
									<option value={index}>{header}</option>
								{/each}
							</select>
						</div>
					{/each}
				</div>

				{#if !mappingValid}
					<p class="text-sm text-fe-grey-600">
						{kind === 'reverse-lookup'
							? 'Map the Email column to continue.'
							: 'Map a Full name column — or both First name and Last name — to continue.'}
					</p>
				{/if}

				<!-- Preview of what will actually be submitted -->
				{#if mappingValid && inputCount > 0}
					<div class="overflow-hidden rounded-lg border border-border">
						<div class="border-b border-border bg-fe-grey-50 px-3 py-1.5 text-xs text-fe-grey-600">
							Preview — {inputCount}
							{kind === 'reverse-lookup'
								? inputCount === 1
									? 'email'
									: 'emails'
								: inputCount === 1
									? 'person'
									: 'people'} detected
						</div>
						{#if kind === 'reverse-lookup'}
							{#each csvEmails.slice(0, 3) as email, index (index)}
								<div
									class="border-b border-fe-grey-100 px-3 py-1.5 text-sm text-fe-grey-900 last:border-b-0"
								>
									{email}
								</div>
							{/each}
						{:else}
							{#each csvPeople.slice(0, 3) as person, index (index)}
								<div
									class="flex items-center gap-2 border-b border-fe-grey-100 px-3 py-1.5 text-sm last:border-b-0"
								>
									<span class="font-medium text-fe-grey-900">{person.name}</span>
									{#if person.company}
										<span class="text-fe-grey-600">· {person.company}</span>
									{/if}
									{#if person.jobTitle}
										<span class="text-fe-grey-600">· {person.jobTitle}</span>
									{/if}
								</div>
							{/each}
						{/if}
					</div>
				{/if}
			</div>
		{:else if step === 'configure'}
			<div class="flex flex-col gap-5">
				<div class="flex flex-col gap-2">
					<h2 class="text-sm font-medium text-fe-grey-900">Enrichment data</h2>
					<div class="flex flex-col overflow-hidden rounded-lg border border-border">
						{#if kind === 'reverse-lookup'}
							<!-- The input email itself, always part of the job -->
							<div class="flex h-10 items-center gap-2.5 border-b border-border px-3">
								<span class="flex size-5 items-center justify-center rounded-[4px] bg-pink-100">
									<Icon name="custom-work_email" class="text-[14px]" />
								</span>
								<span class="text-sm text-fe-grey-950">Work email &amp; identity</span>
								<!-- No per-row cost on input fields — the lookup's base credit
								     is folded into the footer total. -->
								<Badge size="sm" variant="muted" class="ml-auto">Input</Badge>
							</div>
						{/if}
						{#each toggleableFields as field (field.key)}
							{@const checked = checkedFields.has(field.key)}
							<button
								type="button"
								class="flex h-10 cursor-pointer items-center gap-2.5 border-b border-border px-3 transition-colors last:border-b-0 hover:bg-fe-grey-50"
								onclick={() => toggleField(field.key)}
							>
								<span
									class={cn(
										'flex size-5 shrink-0 items-center justify-center rounded-[4px] transition-all',
										field.chip,
										!checked && 'opacity-40 grayscale'
									)}
								>
									<Icon name={field.icon} class="text-[14px]" />
								</span>
								<span class="text-sm text-fe-grey-950">{field.label}</span>
								<span class="ml-auto text-xs text-fe-grey-600 tabular-nums">
									{field.credits}
									{field.credits === 1 ? 'credit' : 'credits'}
								</span>
								<Checkbox
									{checked}
									class="pointer-events-none size-3.5"
									tabindex={-1}
									aria-hidden="true"
								/>
							</button>
						{/each}
					</div>
				</div>

				<div class="flex flex-col gap-2">
					<h2 class="text-sm font-medium text-fe-grey-900">
						Add to list <span class="font-normal text-fe-grey-600">· optional</span>
					</h2>
					<ListSelect bind:selectedListId bind:draft />
				</div>
			</div>
		{/if}
	</div>

	<!-- Actions row with continue / start and the credits cost — a fixed
	     bordered bar when framed, flat otherwise. Going back happens through
	     the breadcrumb up top. -->
	{#if step !== 'type'}
		<footer
			class={cn(
				'flex shrink-0 items-center gap-2 px-5',
				framed ? 'border-t border-border py-3' : 'pb-5'
			)}
		>
			{#if step === 'configure'}
				<span class="text-sm text-fe-grey-900">
					{inputCount}
					{inputCount === 1 ? 'contact' : 'contacts'}
				</span>
			{/if}
			<div class="ml-auto flex items-center gap-3">
				{#if step === 'input'}
					{#if inputMode === 'manual'}
						<Button disabled={inputCount === 0} onclick={() => (step = 'configure')}>
							Continue
							{#if inputCount > 0}
								<span class="font-normal tabular-nums opacity-70"
									>with {inputCount} {inputCount === 1 ? 'contact' : 'contacts'}</span
								>
							{/if}
						</Button>
					{:else}
						<Button disabled={csv === null} onclick={() => (step = 'mapping')}>Continue</Button>
					{/if}
				{:else if step === 'mapping'}
					<Button disabled={!mappingValid || inputCount === 0} onclick={() => (step = 'configure')}>
						Continue
					</Button>
				{:else if step === 'configure'}
					<span class="flex items-center gap-1 text-sm text-fe-grey-900">
						<Icon name="custom-credits" class="text-[14px] text-fe-credits-800" />
						<span class="tabular-nums">up to {creditsPerPerson * inputCount}</span>
						credits
					</span>
					<Button disabled={!canStart} onclick={start}>
						<Icon name="auto_awesome" class="opacity-75" />
						Start enrichment
					</Button>
				{/if}
			</div>
		</footer>
	{/if}
</div>
