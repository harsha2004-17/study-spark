const STORAGE_KEY = 'quizforge_chat_session';
const HISTORY_KEY = 'quizforge_chat_history';
const UUID_V4_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

// Clear chat history and session on application initialization (page reload/refresh)
if (typeof window !== 'undefined' && window.localStorage) {
  try {
    window.localStorage.removeItem(HISTORY_KEY);
    window.localStorage.removeItem(STORAGE_KEY);
  } catch (e) {
    // Ignore storage blocker errors
  }
}

/**
 * Validates whether a given session ID matches the UUID v4 format.
 * 
 * @param {string | null | undefined} sessionId The session ID to validate.
 * @returns {boolean} True if the format is valid, otherwise false.
 */
export const validateSessionId = (sessionId: string | null | undefined): boolean => {
  if (!sessionId) return false;
  return UUID_V4_REGEX.test(sessionId);
};

/**
 * Generates a new secure UUID v4.
 * Uses window.crypto.randomUUID if available, with a secure fallback using getRandomValues.
 * 
 * @returns {string} The generated UUID.
 */
export const generateSessionId = (): string => {
  try {
    if (typeof window !== 'undefined' && window.crypto) {
      if (typeof window.crypto.randomUUID === 'function') {
        return window.crypto.randomUUID();
      }
      if (typeof window.crypto.getRandomValues === 'function') {
        const array = new Uint8Array(16);
        window.crypto.getRandomValues(array);
        
        // Set variant and version bits for UUID v4
        array[6] = (array[6] & 0x0f) | 0x40; // version 4
        array[8] = (array[8] & 0x3f) | 0x80; // variant 10xx
        
        const hex = Array.from(array, (b) => b.toString(16).padStart(2, '0')).join('');
        return [
          hex.substring(0, 8),
          hex.substring(8, 12),
          hex.substring(12, 16),
          hex.substring(16, 20),
          hex.substring(20, 32),
        ].join('-');
      }
    }
  } catch (e) {
    // Gracefully catch unexpected environments and fallback
  }

  // Final fallback (pseudorandom in case of strict environment blocks)
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
};

/**
 * Stores the session ID safely in localStorage.
 * Handles storage failure cases (e.g. private mode, quota limits) gracefully.
 * 
 * @param {string} sessionId The session ID to store.
 */
export const saveSessionId = (sessionId: string): void => {
  if (!validateSessionId(sessionId)) return;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY, sessionId);
    }
  } catch (e) {
    // Gracefully ignore local storage limitations (quota exceeded, blockages)
  }
};

// Alias for backwards compatibility
export const saveSession = saveSessionId;

/**
 * Removes the session ID from localStorage.
 */
export const clearSessionId = (): void => {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  } catch (e) {
    // Ignore context blockages
  }
};

// Alias for backwards compatibility
export const clearSession = clearSessionId;

/**
 * Checks if a valid session ID currently exists in localStorage.
 * 
 * @returns {boolean} True if a valid session exists, otherwise false.
 */
export const hasSession = (): boolean => {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const id = window.localStorage.getItem(STORAGE_KEY);
      return validateSessionId(id);
    }
  } catch (e) {
    // Ignore storage blockage errors
  }
  return false;
};

/**
 * Retrieves the current valid session ID.
 * If none exists or the existing session is corrupted, generates and stores a new one.
 * 
 * @returns {string} The active session ID.
 */
export const getSessionId = (): string => {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const id = window.localStorage.getItem(STORAGE_KEY);
      if (validateSessionId(id)) {
        return id!;
      }
    }
  } catch (e) {
    // Ignore read blockages
  }

  // Generate a fresh session ID if empty or invalid
  const newId = generateSessionId();
  saveSessionId(newId);
  return newId;
};

/**
 * Deletes the current session, generates and stores a new UUID, and returns it.
 * 
 * @returns {string} The new session ID.
 */
export const refreshSession = (): string => {
  clearSessionId();
  const newId = generateSessionId();
  saveSessionId(newId);
  return newId;
};
