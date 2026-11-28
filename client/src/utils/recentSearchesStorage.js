import { File, Paths } from 'expo-file-system';

const isWeb = typeof window !== 'undefined' && typeof window.document !== 'undefined';

const STORAGE_KEY = 'pricetrail_recent_searches_v1';
const MAX_RECENT_SEARCHES = 8;

function getNativeStorageFile() {
  return new File(Paths.document, 'pricetrail-recent-searches.json');
}

async function writeRecentSearches(searches) {
  const payload = JSON.stringify(searches);
  try {
    if (isWeb) {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(STORAGE_KEY, payload);
      }
      return;
    }
    const file = getNativeStorageFile();
    file.write(payload);
  } catch {
    // Ignore storage write errors to keep UI responsive
  }
}

/**
 * Loads the list of recent search queries from local storage.
 */
export async function loadRecentSearches() {
  try {
    if (isWeb) {
      if (typeof window !== 'undefined' && window.localStorage) {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
      }
      return [];
    }

    const file = getNativeStorageFile();
    if (!file.exists) return [];
    const raw = await file.text();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Prepends a query to recent searches (deduplicated, capped at MAX_RECENT_SEARCHES)
 * and persists the updated list.
 */
export async function addRecentSearch(query, currentSearches = []) {
  const clean = typeof query === 'string' ? query.trim() : '';
  if (!clean) return currentSearches;

  const lower = clean.toLowerCase();
  const filtered = currentSearches.filter((item) => item.toLowerCase() !== lower);
  const next = [clean, ...filtered].slice(0, MAX_RECENT_SEARCHES);

  await writeRecentSearches(next);
  return next;
}

/**
 * Clears all recent searches from local storage.
 */
export async function clearRecentSearches() {
  await writeRecentSearches([]);
  return [];
}
