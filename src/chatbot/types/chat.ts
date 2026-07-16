/**
 * Role of the message sender in the chat conversation.
 */
export type ChatRole = 'user' | 'assistant' | 'system';

/**
 * Represents a reference or source cited by the chatbot.
 */
export interface Source {
  id: string;
  title: string;
  url?: string;
  content?: string;
  document?: string;
  score?: number;
  page?: number;
  chunk?: number;
}

export type ChatSource = Source;

/**
 * Details a citation mapped to a specific text substring in the response.
 */
export interface Citation {
  sourceId: string;
  text: string;
  startIndex: number;
  endIndex: number;
}

/**
 * Types of chatbot messages.
 */
export type ChatMessageType = 'user' | 'assistant' | 'loading' | 'error' | 'citation' | 'feedback' | 'system';

/**
 * Status of the message delivery/processing.
 */
export type MessageStatus = 'sending' | 'sent' | 'failed' | 'loading';

/**
 * Extensible metadata for messages.
 */
export interface MessageMetadata {
  sources?: ChatSource[];
  citations?: Citation[];
  feedback?: 'helpful' | 'unhelpful' | null;
  isEdited?: boolean;
  isDelivered?: boolean;
  isRead?: boolean;
  [key: string]: any;
}

/**
 * Represents a single message in the chat conversation.
 */
export interface ChatMessage {
  id: string;
  role: ChatRole;
  type: ChatMessageType;
  content: string;
  timestamp: Date;
  status: MessageStatus;
  metadata?: MessageMetadata;
}

/**
 * Suggested conversation starter card for the user.
 */
export interface SuggestedQuestion {
  id: string;
  title: string;
  description: string;
  prompt: string;
  icon: string;
}

/**
 * State representation for the current typing indicator.
 */
export interface TypingState {
  isTyping: boolean;
  userName?: string;
}

/**
 * Overall chatbot state.
 */
export interface ChatState {
  messages: ChatMessage[];
  isOpen: boolean;
  isTyping: boolean;
  isLoading: boolean;
  error: string | null;
  sessionId: string | null;
}

/**
 * Request payload sent to the chatbot backend.
 */
export interface ChatRequest {
  message: string;
  sessionId: string;
}

/**
 * Response payload received from the chatbot backend.
 */
export interface ChatResponse {
  answer: string;
  sessionId: string;
  sources?: ChatSource[];
  citations?: Citation[];
  suggestedQuestions?: SuggestedQuestion[];
}

/**
 * Persistent local conversation history structure.
 */
export interface PersistedConversation {
  session_id: string;
  messages: ChatMessage[];
  created_at: string;
  updated_at: string;
  version: string;
}

/**
 * Context value structure exposed to React components.
 */
export interface ChatContext extends ChatState {
  openChat: () => void;
  closeChat: () => void;
  toggleChat: () => void;
  setTyping: (isTyping: boolean) => void;
  setLoading: (isLoading: boolean) => void;
  setError: (error: string | null) => void;
  clearError: () => void;
  setSessionId: (sessionId: string | null) => void;
  setMessages: (messages: ChatMessage[]) => void;
  addMessage: (message: ChatMessage) => void;
  addUserMessage: (content: string) => void;
  addAssistantMessage: (content: string, metadata?: MessageMetadata) => void;
  addErrorMessage: (errorContent: string) => void;
  addLoadingMessage: () => string;
  removeLoadingMessage: (id: string) => void;
  clearMessages: () => void;
  clearConversation: () => void;
  resetChat: () => void;
  refreshSession: () => void;
  clearSession: () => void;
  sendMessage: (content: string) => Promise<void>;
}

/**
 * Structured error representing an API or network failure.
 */
export interface ChatError {
  message: string;
  code: 'NETWORK_ERROR' | 'TIMEOUT' | 'RATE_LIMITED' | 'UNAUTHORIZED' | 'SERVER_UNAVAILABLE' | 'UNKNOWN';
  httpStatus?: number;
}
