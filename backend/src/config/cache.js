import NodeCache from 'node-cache';

export const HUBS_CACHE_TTL_SECONDS = 60;
export const HUBS_CACHE_KEY = 'all_hubs';

const hubCache = new NodeCache({
  stdTTL: HUBS_CACHE_TTL_SECONDS,
  checkperiod: 120,
  useClones: true,
});

export function getCachedHubs() {
  return hubCache.get(HUBS_CACHE_KEY);
}

export function setCachedHubs(payload, ttl = HUBS_CACHE_TTL_SECONDS) {
  return hubCache.set(HUBS_CACHE_KEY, payload, ttl);
}

export function invalidateHubsCache() {
  return hubCache.del(HUBS_CACHE_KEY);
}

export function getHubCacheInstance() {
  return hubCache;
}

export default hubCache;
