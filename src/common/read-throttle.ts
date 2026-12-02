/**
 * Relaxed buckets for public curriculum reads. A screen costs three requests
 * (subject → chapter → lesson), so the global 3/s and 20/10 s windows would
 * 429 normal navigation. The limits stay finite so scraping is still capped.
 */
export const READ_THROTTLE = {
  short: { limit: 20, ttl: 1_000 },
  medium: { limit: 120, ttl: 10_000 },
  long: { limit: 600, ttl: 60_000 },
};
