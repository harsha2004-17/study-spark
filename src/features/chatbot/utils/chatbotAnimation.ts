import React from 'react';

export type BubbleAnimationState = 'hidden' | 'visible' | 'fading' | 'shrinking';

/**
 * getBubbleStyles - Generates progressive transitions for the exit animations.
 * Sequence: opacity fade (300ms) -> horizontal shrink width/padding (200ms).
 */
export const getBubbleStyles = (state: BubbleAnimationState): React.CSSProperties => {
  const baseTransition = 'opacity 300ms ease-out, max-width 200ms ease-in-out, transform 300ms ease-out, padding 200ms ease-in-out, margin 200ms ease-in-out, border-width 200ms ease-in-out';

  switch (state) {
    case 'visible':
      return {
        opacity: 1,
        maxWidth: '320px',
        transform: 'scale(1) translateY(0)',
        transition: baseTransition,
        overflow: 'hidden',
      };

    case 'fading':
      return {
        opacity: 0,
        maxWidth: '320px',
        transform: 'scale(0.95) translateY(4px)',
        transition: baseTransition,
        overflow: 'hidden',
      };

    case 'shrinking':
      return {
        opacity: 0,
        maxWidth: '0px',
        padding: '0px',
        margin: '0px',
        borderWidth: '0px',
        borderColor: 'transparent',
        transform: 'scale(0.95) translateY(4px)',
        transition: baseTransition,
        overflow: 'hidden',
      };

    case 'hidden':
    default:
      return {
        display: 'none',
      };
  }
};
