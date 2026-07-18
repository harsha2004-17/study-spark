import React, { createContext, useContext, useState, useCallback, useMemo, useEffect } from 'react';
import { ChatContext as ChatContextType, ChatMessage, MessageMetadata } from '../types/chat';
import { getSessionId, refreshSession as refreshSessionUtil, clearSession as clearSessionUtil } from '../utils/session';
import { RAGService } from '../services/ragApi';
import { loadConversation, saveConversation, clearConversation as clearConversationHistory } from '../utils/history';
import { soundManager } from '../utils/soundManager';
import { chatbotStorage } from '../../features/chatbot/utils/chatbotStorage';
import {
  trackChatOpened,
  trackChatClosed,
  trackChatMessageSent,
  trackChatResponseReceived,
  trackChatError,
} from '../../lib/analytics';

export const ChatContext = createContext<ChatContextType | undefined>(undefined);

interface ChatProviderProps {
  children: React.ReactNode;
}

/**
 * ChatProvider - Centralized state manager for the QuizForge chatbot.
 * Manages chat visibility, messages, session, loading, typing, and error states.
 */
export const ChatProvider: React.FC<ChatProviderProps> = ({ children }) => {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [isTyping, setIsTyping] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setErrorState] = useState<string | null>(null);
  
  // Track mount status for cancellation safety to prevent state updates after unmount
  const isMountedRef = React.useRef(true);
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // Lazy initializer to read/generate session ID once during mount
  const [sessionId, setSessionIdState] = useState<string | null>(() => getSessionId());

  // Lazy initializer to load conversation history matched to current session ID
  const [messages, setMessagesState] = useState<ChatMessage[]>(() => {
    const currentSessionId = getSessionId();
    return currentSessionId ? loadConversation(currentSessionId) : [];
  });

  // Automatically save conversation whenever messages or session change
  useEffect(() => {
    if (sessionId && messages.length > 0) {
      saveConversation(sessionId, messages);
    } else if (sessionId && messages.length === 0) {
      clearConversationHistory();
    }
  }, [messages, sessionId]);

  const openChat = useCallback(() => {
    setIsOpen(true);
    const currentSessionId = sessionId || getSessionId();
    trackChatOpened(currentSessionId);
  }, [sessionId]);

  const closeChat = useCallback(() => {
    setIsOpen(false);
    const currentSessionId = sessionId || getSessionId();
    trackChatClosed(currentSessionId, messages.length);
    setMessagesState([]);
    clearConversationHistory();
  }, [sessionId, messages.length]);

  const toggleChat = useCallback(() => {
    setIsOpen((prev) => {
      const nextState = !prev;
      const currentSessionId = sessionId || getSessionId();
      if (nextState) {
        trackChatOpened(currentSessionId);
      } else {
        trackChatClosed(currentSessionId, messages.length);
        setMessagesState([]);
        clearConversationHistory();
      }
      return nextState;
    });
  }, [sessionId, messages.length]);

  const setTyping = useCallback((typing: boolean) => {
    setIsTyping(typing);
  }, []);

  const setLoading = useCallback((loading: boolean) => {
    setIsLoading(loading);
  }, []);

  const setError = useCallback((err: string | null) => {
    setErrorState(err);
  }, []);

  const clearError = useCallback(() => {
    setErrorState(null);
  }, []);

  const setSessionId = useCallback((id: string | null) => {
    setSessionIdState(id);
  }, []);

  const setMessages = useCallback((msgs: ChatMessage[]) => {
    setMessagesState(msgs);
  }, []);

  const addMessage = useCallback((message: ChatMessage) => {
    setMessagesState((prev) => [...prev, message]);
  }, []);

  const addUserMessage = useCallback((content: string) => {
    const userMsg: ChatMessage = {
      id: `msg-user-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      role: 'user',
      type: 'user',
      content,
      timestamp: new Date(),
      status: 'sent',
    };
    setMessagesState((prev) => [...prev, userMsg]);
  }, []);

  const addAssistantMessage = useCallback((content: string, metadata?: MessageMetadata) => {
    const botMsg: ChatMessage = {
      id: `msg-bot-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      role: 'assistant',
      type: 'assistant',
      content,
      timestamp: new Date(),
      status: 'sent',
      metadata,
    };
    setMessagesState((prev) => [...prev, botMsg]);
  }, []);

  const addErrorMessage = useCallback((errorContent: string) => {
    const errMsg: ChatMessage = {
      id: `msg-err-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      role: 'assistant',
      type: 'error',
      content: errorContent,
      timestamp: new Date(),
      status: 'failed',
    };
    setMessagesState((prev) => [...prev, errMsg]);
  }, []);

  const addLoadingMessage = useCallback((): string => {
    const loadId = `msg-load-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const loadMsg: ChatMessage = {
      id: loadId,
      role: 'assistant',
      type: 'loading',
      content: '',
      timestamp: new Date(),
      status: 'loading',
    };
    setMessagesState((prev) => [...prev, loadMsg]);
    return loadId;
  }, []);

  const removeLoadingMessage = useCallback((id: string) => {
    setMessagesState((prev) => prev.filter((msg) => msg.id !== id));
  }, []);

  const clearMessages = useCallback(() => {
    setMessagesState([]);
  }, []);

  const clearConversation = useCallback(() => {
    setMessagesState([]);
    clearConversationHistory();
  }, []);

  const resetChat = useCallback(() => {
    setMessagesState([]);
    setIsOpen(false);
    setIsTyping(false);
    setIsLoading(false);
    setErrorState(null);
    const newId = refreshSessionUtil();
    setSessionIdState(newId);
    clearConversationHistory();
  }, []);

  const refreshSession = useCallback(() => {
    const newId = refreshSessionUtil();
    setSessionIdState(newId);
    clearConversationHistory();
  }, []);

  const clearSession = useCallback(() => {
    clearSessionUtil();
    setSessionIdState(null);
    clearConversationHistory();
  }, []);

  // Live message sending logic connecting to Railway RAG Backend
  const sendMessage = useCallback(async (content: string): Promise<void> => {
    const trimmed = content.trim();
    if (!trimmed || isLoading) return; // Request lock: Ignore duplicate submissions during active requests

    const currentSessionId = sessionId || getSessionId();

    // 1. Immediately append the user message
    addUserMessage(trimmed);
    setErrorState(null);

    // Track message sent analytics
    trackChatMessageSent(currentSessionId, trimmed.length, messages.length + 1);

    // 2. Set loading and typing indicators & add loading message
    setIsLoading(true);
    setIsTyping(true);
    const loadingId = addLoadingMessage();
    const startTime = performance.now();

    try {
      // 3. Call the Railway API via RAGService
      const res = await RAGService.sendMessage({
        message: trimmed,
        sessionId: currentSessionId,
      });

      if (!isMountedRef.current) return;

      const responseTimeMs = performance.now() - startTime;

      // 4. Remove loading message and append assistant response
      removeLoadingMessage(loadingId);
      addAssistantMessage(res.answer, {
        sources: res.sources,
        citations: res.citations,
      });
      chatbotStorage.setChatUsed();

      // Track response received analytics
      trackChatResponseReceived({
        sessionId: currentSessionId,
        responseLength: res.answer.length,
        responseTimeMs,
        sourcesCount: res.sources?.length || 0,
        citationsCount: res.citations?.length || 0,
        conversationLength: messages.length + 2,
      });
    } catch (err: any) {
      if (!isMountedRef.current) return;

      const errorMsgCode = err.code || 'UNKNOWN';

      // Track error analytics
      trackChatError({
        sessionId: currentSessionId,
        errorType: errorMsgCode,
        httpStatus: err.httpStatus,
      });

      const friendlyError = "Sorry, I'm having trouble connecting right now. Please try again.";

      setErrorState(friendlyError);

      // Remove loading message and append error message
      removeLoadingMessage(loadingId);
      addErrorMessage(friendlyError);
    } finally {
      if (isMountedRef.current) {
        // 5. Hide indicators and enable Send button
        setIsTyping(false);
        setIsLoading(false);
      }
    }
  }, [sessionId, isLoading, messages, addUserMessage, addLoadingMessage, removeLoadingMessage, addAssistantMessage, addErrorMessage]);

  const contextValue = useMemo<ChatContextType>(() => ({
    messages,
    isOpen,
    isTyping,
    isLoading,
    error,
    sessionId,
    openChat,
    closeChat,
    toggleChat,
    setTyping,
    setLoading,
    setError,
    clearError,
    setSessionId,
    setMessages,
    addMessage,
    addUserMessage,
    addAssistantMessage,
    addErrorMessage,
    addLoadingMessage,
    removeLoadingMessage,
    clearMessages,
    clearConversation,
    resetChat,
    refreshSession,
    clearSession,
    sendMessage,
  }), [
    messages,
    isOpen,
    isTyping,
    isLoading,
    error,
    sessionId,
    openChat,
    closeChat,
    toggleChat,
    setTyping,
    setLoading,
    setError,
    clearError,
    setSessionId,
    setMessages,
    addMessage,
    addUserMessage,
    addAssistantMessage,
    addErrorMessage,
    addLoadingMessage,
    removeLoadingMessage,
    clearMessages,
    clearConversation,
    resetChat,
    refreshSession,
    clearSession,
    sendMessage,
  ]);

  return (
    <ChatContext.Provider value={contextValue}>
      {children}
    </ChatContext.Provider>
  );
};

/**
 * Hook to access the ChatContext directly (kept for backward compatibility with widget/window views).
 * 
 * @returns {ChatContextType} The chatbot context.
 * @throws {Error} If used outside of a ChatProvider.
 */
export const useChatContext = (): ChatContextType => {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error('useChatContext must be used within a ChatProvider');
  }
  return context;
};
