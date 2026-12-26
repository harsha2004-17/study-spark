import React from 'react';

/**
 * Custom editorial SVG illustrations for QuizForge Study Atelier.
 * Uses consistent 1.5px strokes, currentColor / semantic tokens, and zero raster dependencies.
 */

export const TextIngestionIllustration: React.FC<{ className?: string }> = ({ className = 'w-full h-36' }) => (
  <svg
    viewBox="0 0 280 120"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {/* Source Document Sheet */}
    <rect x="16" y="18" width="68" height="84" rx="3" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.5" />
    <path d="M68 18V34H84" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.5" />
    <line x1="28" y1="42" x2="70" y2="42" stroke="currentColor" strokeOpacity="0.25" strokeWidth="1.5" />
    <line x1="28" y1="54" x2="64" y2="54" stroke="currentColor" strokeOpacity="0.25" strokeWidth="1.5" />
    <line x1="28" y1="66" x2="72" y2="66" stroke="currentColor" strokeOpacity="0.25" strokeWidth="1.5" />
    <line x1="28" y1="78" x2="56" y2="78" stroke="currentColor" strokeOpacity="0.25" strokeWidth="1.5" />

    {/* Extraction Flow Arrow */}
    <path d="M96 60H140" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 3" strokeOpacity="0.55" />
    <path d="M135 55L141 60L135 65" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />

    {/* Clean Structured Chunks */}
    <rect x="154" y="20" width="110" height="22" rx="2" stroke="currentColor" strokeWidth="1.5" className="text-primary" />
    <circle cx="166" cy="31" r="2.5" fill="currentColor" className="text-primary" />
    <line x1="176" y1="31" x2="250" y2="31" stroke="currentColor" strokeOpacity="0.65" strokeWidth="1.5" />

    <rect x="154" y="49" width="110" height="22" rx="2" stroke="currentColor" strokeOpacity="0.5" strokeWidth="1.5" />
    <circle cx="166" cy="60" r="2.5" fill="currentColor" fillOpacity="0.6" />
    <line x1="176" y1="60" x2="240" y2="60" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.5" />

    <rect x="154" y="78" width="110" height="22" rx="2" stroke="currentColor" strokeOpacity="0.3" strokeWidth="1.5" />
    <circle cx="166" cy="89" r="2.5" fill="currentColor" fillOpacity="0.35" />
    <line x1="176" y1="89" x2="232" y2="89" stroke="currentColor" strokeOpacity="0.3" strokeWidth="1.5" />
  </svg>
);

export const ExamEngineIllustration: React.FC<{ className?: string }> = ({ className = 'w-full h-36' }) => (
  <svg
    viewBox="0 0 280 120"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {/* Authoritative Server Chronometer */}
    <circle cx="66" cy="62" r="34" stroke="currentColor" strokeOpacity="0.4" strokeWidth="1.5" />
    <circle cx="66" cy="62" r="26" stroke="currentColor" strokeOpacity="0.18" strokeWidth="1" strokeDasharray="2 3" />
    <line x1="66" y1="22" x2="66" y2="28" stroke="currentColor" strokeWidth="1.5" />
    <line x1="58" y1="22" x2="74" y2="22" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    <path d="M66 44V62L78 70" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="text-primary" />

    {/* Connector */}
    <path d="M110 62H144" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.5" />
    <circle cx="144" cy="62" r="3" fill="currentColor" className="text-primary" />

    {/* Sealed Grading Sheet */}
    <rect x="156" y="22" width="106" height="78" rx="3" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.5" />
    <line x1="170" y1="40" x2="246" y2="40" stroke="currentColor" strokeOpacity="0.3" strokeWidth="1.5" />
    <path d="M172 60L177 65L187 54" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="text-primary" />
    <line x1="196" y1="60" x2="244" y2="60" stroke="currentColor" strokeOpacity="0.6" strokeWidth="1.5" />
    <circle cx="177" cy="80" r="4" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.5" />
    <line x1="196" y1="80" x2="236" y2="80" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.5" />
  </svg>
);

export const SpacedRepetitionIllustration: React.FC<{ className?: string }> = ({ className = 'w-full h-36' }) => (
  <svg
    viewBox="0 0 280 120"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {/* Axis */}
    <line x1="24" y1="96" x2="258" y2="96" stroke="currentColor" strokeOpacity="0.25" strokeWidth="1.5" />
    <line x1="24" y1="22" x2="24" y2="96" stroke="currentColor" strokeOpacity="0.25" strokeWidth="1.5" />

    {/* Decay Curve */}
    <path
      d="M28 32C46 58 64 76 88 86"
      stroke="currentColor"
      strokeOpacity="0.3"
      strokeWidth="1.5"
      strokeDasharray="3 3"
    />

    {/* SM-2 Recall Reinforcements */}
    <path
      d="M28 32C48 34 62 46 76 58L78 30C106 32 126 42 146 50L148 26C184 28 214 34 252 38"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="text-primary"
    />

    {/* Review Nodes */}
    <circle cx="78" cy="30" r="3.5" fill="currentColor" className="text-primary" />
    <circle cx="148" cy="26" r="3.5" fill="currentColor" className="text-primary" />
    <circle cx="252" cy="38" r="3.5" fill="currentColor" className="text-primary" />

    {/* Interval Markers */}
    <line x1="78" y1="92" x2="78" y2="100" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.5" />
    <line x1="148" y1="92" x2="148" y2="100" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.5" />
    <line x1="252" y1="92" x2="252" y2="100" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.5" />
  </svg>
);

export const BotanicalSprig: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M12 21V7M12 13C12 9.5 15 6.5 19 6C19 10 16 13 12 13ZM12 10C12 7 9.5 4.5 6 4C6 7.5 8.5 10 12 10Z"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);
