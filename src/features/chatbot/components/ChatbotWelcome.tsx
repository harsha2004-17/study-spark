import React from 'react';
import { useChatbotWelcome } from '../hooks/useChatbotWelcome';
import { ChatWidget } from '../../../chatbot/components/ChatWidget';
import { ChatbotWelcomeBubble } from './ChatbotWelcomeBubble';

/**
 * ChatbotWelcome - Controller component coordinating chatbot widget and onboarding welcome bubble.
 */
export const ChatbotWelcome: React.FC = () => {
  const {
    shouldShowWidget,
    bubbleState,
    handleStartChat,
    handleDismiss,
  } = useChatbotWelcome();

  return (
    <>
      {/* Floating Launcher Button */}
      <ChatWidget visible={shouldShowWidget} />

      {/* Onboarding Welcome Bubble */}
      <ChatbotWelcomeBubble
        bubbleState={bubbleState}
        onStartChat={handleStartChat}
        onDismiss={handleDismiss}
      />
    </>
  );
};
export default ChatbotWelcome;
