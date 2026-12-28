import { HttpError } from '../utils/HttpError.js';

const RESULT_LIMIT = 5;
const TIMEOUT_MS = 5000;

// Searches songs in the iTunes Search API (no registration or key needed).
export async function searchExternal(query) {
  if (typeof query !== 'string' || query.trim() === '') {
    throw new HttpError(400, 'Query parameter "query" is required');
  }

  const url = new URL(process.env.EXTERNAL_API_URL);
  url.searchParams.set('term', query.trim());
  url.searchParams.set('entity', 'song');
  url.searchParams.set('limit', RESULT_LIMIT);

  let results;
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!response.ok) {
      throw new Error(`iTunes answered with status ${response.status}`);
    }
    const body = await response.json();
    if (!Array.isArray(body.results)) {
      throw new Error('iTunes sent an unexpected answer');
    }
    results = body.results;
  } catch (error) {
    // No connection, timeout, error status or invalid JSON
    console.error('External API error:', error);
    throw new HttpError(502, 'The external music service is unavailable, try again later');
  }

  if (results.length === 0) {
    throw new HttpError(404, `No songs found for "${query.trim()}"`);
  }

  // Only the fields the page needs, not the whole response
  return results.map((item) => ({
    title: item.trackName,
    artist: item.artistName,
    album: item.collectionName ?? null,
    releaseDate: item.releaseDate?.slice(0, 10) ?? null,
  }));
}
