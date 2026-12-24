import type { FeaturamaClient } from '../../client';
import type { FeatureRequest } from '../../types';

const PAGE_SIZE = 100;
const MAX_PAGES = 5;

/** The public API has no endpoint for a single request. Declined requests are never listed. */
export async function findRequest(
  client: FeaturamaClient,
  id: string,
  submitterIdentifier: string
): Promise<FeatureRequest | null> {
  for (let page = 1; page <= MAX_PAGES; page++) {
    const { items, totalCount } = await client.getRequests({ page, pageSize: PAGE_SIZE, submitterIdentifier });
    const request = items.find((item) => item.id === id);
    if (request) return request;
    if (page * PAGE_SIZE >= totalCount || items.length === 0) break;
  }
  return null;
}
