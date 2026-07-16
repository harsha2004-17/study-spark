import React, { useState, useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { soundManager } from '../utils/soundManager';

interface TypewriterMessageProps {
  text: string;
  speed?: number; // typing speed per character tick in ms
  onComplete?: () => void;
  markdownComponents?: any;
}

/**
 * TypewriterMessage - Progressively types assistant replies with cursor indicators and auto-scrolling.
 */
export const TypewriterMessage: React.FC<TypewriterMessageProps> = ({
  text,
  speed = 15,
  onComplete,
  markdownComponents,
}) => {
  const [displayedText, setDisplayedText] = useState('');
  const [isDone, setIsDone] = useState(false);
  const textRef = useRef(text);
  const onCompleteRef = useRef(onComplete);

  // Sync refs to prevent re-executing effect loops on state changes
  useEffect(() => {
    textRef.current = text;
    onCompleteRef.current = onComplete;
  }, [text, onComplete]);

  useEffect(() => {
    // Check reduced motion accessibility setting
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      setDisplayedText(textRef.current);
      setIsDone(true);
      if (onCompleteRef.current) {
        onCompleteRef.current();
      }
      return;
    }

    setDisplayedText('');
    setIsDone(false);

    let currentIndex = 0;
    const fullText = textRef.current;
    // Reveal 3 characters per frame tick for performance and a natural flow appearance
    const charsPerTick = 3;

    const intervalId = setInterval(() => {
      currentIndex += charsPerTick;
      if (currentIndex >= fullText.length) {
        setDisplayedText(fullText);
        setIsDone(true);
        clearInterval(intervalId);
        soundManager.playResponseSound(); // Play response complete chime
        if (onCompleteRef.current) {
          onCompleteRef.current();
        }
      } else {
        setDisplayedText(fullText.substring(0, currentIndex));
      }

      // Automatically keep the messages container scrolled to bottom
      const container = document.querySelector('.chat-scrollbar');
      if (container) {
        container.scrollTop = container.scrollHeight;
      }
    }, speed * charsPerTick);

    return () => {
      clearInterval(intervalId);
    };
  }, [speed]);

  return (
    <div className="relative">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={markdownComponents}
      >
        {displayedText}
      </ReactMarkdown>

      {/* Blinking typing cursor element */}
      {!isDone && (
        <span className="inline-block w-1.5 h-4 ml-0.5 bg-primary/75 animate-pulse select-none align-middle cursor-blink" />
      )}

      <style>{`
        @keyframes cursor-blink {
          0%, 100% { opacity: 1; }
          50% { opacity: 0; }
        }
        .cursor-blink {
          animation: cursor-blink 0.8s infinite;
        }
      `}</style>
    </div>
  );
};
