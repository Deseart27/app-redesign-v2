import { redirect } from '@sveltejs/kit';
import type { PageLoad } from './$types';

// Old deep links (…/new?kind=…&input=csv) keep working via this redirect:
// the enrichments home then opens the dialog or forwards to the per-type
// page (…/new/[kind]), per the prototype's enrichment-flow setting.
export const load: PageLoad = ({ url }) => {
	redirect(307, `/v1/enrichments${url.search}`);
};
