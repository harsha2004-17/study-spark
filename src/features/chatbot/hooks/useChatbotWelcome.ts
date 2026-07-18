import { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useChatContext } from '../../../chatbot/context/ChatProvider';
import { chatbotStorage } from '../utils/chatbotStorage';
import { BubbleAnimationState } from '../utils/chatbotAnimation';
import { getRouteExperience } from '../../shared/utils/routeExperience';

// Module level in-memory variable to track if the welcome bubble was dismissed during this SPA visit
let dismissedThisVisit = false;

/**
 * useChatbotWelcome - Manages display states, entrance sequences, auto-hide, and exit transitions.
 */
export const useChatbotWelcome = () => {
  const location = useLocation();
  const { isOpen, openChat } = useChatContext();

  const [shouldShowWidget, setShouldShowWidget] = useState(false);
  const [bubbleState, setBubbleState] = useState<BubbleAnimationState>('hidden');

  // Sync bubbleState with mutable ref to prevent closure staleness in async timers
  const bubbleStateRef = useRef<BubbleAnimationState>('hidden');
  useEffect(() => {
    bubbleStateRef.current = bubbleState;
  }, [bubbleState]);

  // Timers references for reliable cleanup on unmount
  const widgetTimerRef = useRef<NodeJS.Timeout | null>(null);
  const bubbleTimerRef = useRef<NodeJS.Timeout | null>(null);
  const autoHideTimerRef = useRef<NodeJS.Timeout | null>(null);
  const exitTimerRef = useRef<NodeJS.Timeout | null>(null);

  const isChatbotAllowed = getRouteExperience(location.pathname).chatbot;
  const isLandingPage = location.pathname === '/';
  const hasUsed = chatbotStorage.hasUsedChat();
 
  // Eligible if chatbot is allowed, on the landing page, chat has not been used, chat window is closed, and not dismissed in this visit
  const isWelcomeEligible = isChatbotAllowed && isLandingPage && !hasUsed && !isOpen && !dismissedThisVisit;

  // Multi-step exit animation trigger (visible -> fade 300ms -> shrink 200ms -> hidden)
  const triggerExitSequence = () => {
    if (bubbleStateRef.current === 'fading' || bubbleStateRef.current === 'shrinking' || bubbleStateRef.current === 'hidden') {
      return;
    }

    if (autoHideTimerRef.current) {
      clearTimeout(autoHideTimerRef.current);
    }

    setBubbleState('fading');
    bubbleStateRef.current = 'fading';

    exitTimerRef.current = setTimeout(() => {
      setBubbleState('shrinking');
      bubbleStateRef.current = 'shrinking';

      exitTimerRef.current = setTimeout(() => {
        setBubbleState('hidden');
        bubbleStateRef.current = 'hidden';
      }, 200);
    }, 300);
  };

  useEffect(() => {
    // Clear any active timers
    if (widgetTimerRef.current) clearTimeout(widgetTimerRef.current);
    if (bubbleTimerRef.current) clearTimeout(bubbleTimerRef.current);
    if (autoHideTimerRef.current) clearTimeout(autoHideTimerRef.current);
    if (exitTimerRef.current) clearTimeout(exitTimerRef.current);

    if (!isChatbotAllowed) {
      setShouldShowWidget(false);
      setBubbleState('hidden');
      return;
    }

    if (!isWelcomeEligible) {
      setShouldShowWidget(true);
      setBubbleState('hidden');
      return;
    }

    // Initiate entrance sequence
    setShouldShowWidget(false);
    setBubbleState('hidden');

    // 1. Wait exactly 2 seconds, then animate chatbot icon into view
    widgetTimerRef.current = setTimeout(() => {
      setShouldShowWidget(true);
    }, 2000);

    // 2. Wait 2.5 seconds (2s initial + 500ms transition), then expand welcome bubble
    bubbleTimerRef.current = setTimeout(() => {
      setBubbleState('visible');
      bubbleStateRef.current = 'visible';

      // 3. Inactivity auto-hide timer: automatically dismiss bubble after 5 seconds of inactivity
      autoHideTimerRef.current = setTimeout(() => {
        triggerExitSequence();
      }, 5000);
    }, 2500);

    return () => {
      if (widgetTimerRef.current) clearTimeout(widgetTimerRef.current);
      if (bubbleTimerRef.current) clearTimeout(bubbleTimerRef.current);
      if (autoHideTimerRef.current) clearTimeout(autoHideTimerRef.current);
      if (exitTimerRef.current) clearTimeout(exitTimerRef.current);
    };
  }, [isWelcomeEligible, isOpen]);

  const handleStartChat = () => {
    // Open chat instantly and bypass exit delays
    openChat();
    setBubbleState('hidden');
    bubbleStateRef.current = 'hidden';
    dismissedThisVisit = true;
  };

  const handleDismiss = () => {
    dismissedThisVisit = true;
    triggerExitSequence();
  };

  return {
    shouldShowWidget,
    bubbleState,
    handleStartChat,
    handleDismiss,
  };
};
export default useChatbotWelcome;
