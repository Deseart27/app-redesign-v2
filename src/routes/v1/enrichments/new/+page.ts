import { redirect } from '@sveltejs/kit';
import type { PageLoad } from './$types';

// The new-enrichment flow now lives inline on the enrichments home — old
// deep links (…/new?kind=…&input=csv) keep working via this redirect.
export const load: PageLoad = ({ url }) => {
	redirect(307, `/v1/enrichments${url.search}`);
};
