import { useContext } from 'react';
import { ChatContext } from '../context/ChatProvider';
import { ChatContext as ChatContextType } from '../types/chat';

/**
 * useChat - Custom hook providing global chat state and helper actions.
 * Hides context implementation details from components.
 * 
 * @returns {ChatContextType} The chat context value.
 * @throws {Error} If called outside of a ChatProvider.
 */
export const useChat = (): ChatContextType => {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error('useChat must be used within a ChatProvider');
  }
  return context;
};
