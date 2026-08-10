export type EnrichField = 'mobileNumber' | 'workEmail' | 'personalEmail';

/** 1 credit per email, 10 per phone number — same pricing as leads jobs. */
export const ENRICH_FIELDS: Array<{
	key: EnrichField;
	label: string;
	cta: string;
	icon: string;
	/** Same chip backgrounds as the table column headers. */
	chip: string;
	credits: number;
}> = [
	{
		key: 'mobileNumber',
		label: 'Mobile number',
		cta: 'Find mobile',
		icon: 'custom-phone',
		chip: 'bg-fe-brand-100',
		credits: 10
	},
	{
		key: 'workEmail',
		label: 'Work email',
		cta: 'Find work email',
		icon: 'custom-work_email',
		chip: 'bg-pink-100',
		credits: 1
	},
	{
		key: 'personalEmail',
		label: 'Personal email',
		cta: 'Find personal email',
		icon: 'custom-personal_email',
		chip: 'bg-blue-100',
		credits: 3
	}
];
