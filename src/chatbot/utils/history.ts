import { ChatMessage, PersistedConversation } from '../types/chat';

const HISTORY_KEY = 'quizforge_chat_history';
const MAX_MESSAGES = 50;
const HISTORY_VERSION = '1.0.0';

/**
 * Trims the conversation to keep only the most recent N messages.
 * 
 * @param {ChatMessage[]} messages Messages array.
 * @param {number} max Maximum messages to retain (default: 50).
 * @returns {ChatMessage[]} Trimmed message list.
 */
export const trimConversation = (messages: ChatMessage[], max: number = MAX_MESSAGES): ChatMessage[] => {
  if (messages.length <= max) return messages;
  // Keep only the most recent 'max' items
  return messages.slice(messages.length - max);
};

/**
 * Validates whether the parsed storage object conforms to the PersistedConversation structure.
 * 
 * @param {any} data Parsed JSON object.
 * @returns {boolean} True if the object is valid.
 */
export const validateConversation = (data: any): data is PersistedConversation => {
  if (!data || typeof data !== 'object') return false;
  if (typeof data.session_id !== 'string') return false;
  if (!Array.isArray(data.messages)) return false;
  if (typeof data.version !== 'string') return false;

  // Validate individual messages structure
  for (const msg of data.messages) {
    if (!msg || typeof msg !== 'object') return false;
    if (typeof msg.id !== 'string') return false;
    if (typeof msg.role !== 'string') return false;
    if (typeof msg.type !== 'string') return false;
    if (typeof msg.content !== 'string') return false;
    if (!msg.timestamp) return false;
    if (typeof msg.status !== 'string') return false;
  }

  return true;
};

/**
 * Loads conversation history messages from localStorage.
 * Restores them only if the session_id matches the active one.
 * 
 * @param {string} currentSessionId Active chat session ID.
 * @returns {ChatMessage[]} Restored message list or empty array.
 */
export const loadConversation = (currentSessionId: string): ChatMessage[] => {
  if (!currentSessionId) return [];

  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];

    const parsed = JSON.parse(raw);
    
    // Check validation
    if (!validateConversation(parsed)) {
      console.warn('[ChatbotHistory] Corrupted history detected. Resetting...');
      clearConversation();
      return [];
    }

    // Check session_id match
    if (parsed.session_id !== currentSessionId) {
      console.info('[ChatbotHistory] Session changed. Resetting conversation history.');
      clearConversation();
      return [];
    }

    // Convert string timestamps back to Date objects
    return parsed.messages.map((msg: any) => ({
      ...msg,
      timestamp: new Date(msg.timestamp)
    }));
  } catch (error) {
    console.error('[ChatbotHistory] Failed to load conversation history:', error);
    clearConversation();
    return [];
  }
};

/**
 * Saves the conversation history to localStorage.
 * Trims the message list to the most recent 50 messages before writing.
 * 
 * @param {string} sessionId Active chat session ID.
 * @param {ChatMessage[]} messages Messages array.
 */
export const saveConversation = (sessionId: string, messages: ChatMessage[]): void => {
  if (!sessionId) return;

  try {
    const trimmed = trimConversation(messages);
    
    const conversationObj: PersistedConversation = {
      session_id: sessionId,
      messages: trimmed,
      created_at: messages.length > 0 && messages[0].timestamp 
        ? new Date(messages[0].timestamp).toISOString() 
        : new Date().toISOString(),
      updated_at: new Date().toISOString(),
      version: HISTORY_VERSION
    };

    localStorage.setItem(HISTORY_KEY, JSON.stringify(conversationObj));
  } catch (error) {
    console.error('[ChatbotHistory] Failed to write conversation history to storage:', error);
    // Handle QuotaExceededError or private browsing failures silently to never crash
  }
};

/**
 * Clears the conversation history stored in localStorage.
 */
export const clearConversation = (): void => {
  try {
    localStorage.removeItem(HISTORY_KEY);
  } catch (error) {
    console.error('[ChatbotHistory] Failed to clear conversation history:', error);
  }
};
