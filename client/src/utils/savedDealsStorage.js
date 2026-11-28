import { File, Paths } from 'expo-file-system';

const isWeb = typeof window !== 'undefined' && typeof window.document !== 'undefined';

const STORAGE_KEY = 'pricetrail_saved_state_v1';
const DEFAULT_STATE = {
  deals: [],
  biometricLockEnabled: false
};

function getNativeStorageFile() {
  return new File(Paths.document, 'pricetrail-saved-deals.json');
}

/**
 * Loads saved deals and biometric lock preference from local storage.
 */
export async function loadSavedDealsState() {
  try {
    if (isWeb) {
      if (typeof window !== 'undefined' && window.localStorage) {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (!raw) return DEFAULT_STATE;
        const parsed = JSON.parse(raw);
        return {
          deals: Array.isArray(parsed.deals) ? parsed.deals : [],
          biometricLockEnabled: Boolean(parsed.biometricLockEnabled)
        };
      }
      return DEFAULT_STATE;
    }

    const file = getNativeStorageFile();
    if (!file.exists) return DEFAULT_STATE;
    const raw = await file.text();
    const parsed = JSON.parse(raw);
    return {
      deals: Array.isArray(parsed.deals) ? parsed.deals : [],
      biometricLockEnabled: Boolean(parsed.biometricLockEnabled)
    };
  } catch {
    return DEFAULT_STATE;
  }
}

/**
 * Persists saved deals and biometric lock preference to local storage.
 */
export async function saveDealsState(state) {
  const payload = JSON.stringify({
    deals: Array.isArray(state?.deals) ? state.deals : [],
    biometricLockEnabled: Boolean(state?.biometricLockEnabled)
  });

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
