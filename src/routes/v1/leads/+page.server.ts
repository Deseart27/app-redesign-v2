import { redirect } from '@sveltejs/kit';

export const load = async () => {
	redirect(302, '/v1/leads/people');
};
