import { Link } from 'react-router-dom';

interface LogoProps {
  className?: string;
  variant?: 'default' | 'inverse';
}

/**
 * QuizForge official brand lockup combining the official emblem with the editorial wordmark.
 */
export function Logo({ className = '', variant = 'default' }: LogoProps) {
  const isInverse = variant === 'inverse';

  return (
    <Link
      to="/"
      className={`inline-flex items-center gap-2.5 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded-sm ${className}`}
      aria-label="QuizForge Home"
    >
      <span
        className={`flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-full border p-0.5 transition-transform duration-200 group-hover:scale-[1.03] ${
          isInverse
            ? 'border-[#FAF7F2]/25 bg-[#FAF7F2]'
            : 'border-border/80 bg-white shadow-xs'
        }`}
      >
        <img
          src="/quizforge-logo.svg"
          alt=""
          aria-hidden="true"
          className="h-full w-full object-contain"
        />
      </span>
      <span className="flex items-baseline gap-2">
        <span
          className={`font-display text-lg sm:text-xl font-semibold tracking-tight leading-none ${
            isInverse ? 'text-[#FAF7F2]' : 'text-foreground'
          }`}
        >
          Quiz
          <span className={`italic ${isInverse ? 'text-[#84C7A0]' : 'text-primary'}`}>
            Forge
          </span>
        </span>
        <span
          className={`hidden sm:inline-block font-mono-tabular text-[9px] uppercase tracking-[0.18em] border-l pl-2 leading-none ${
            isInverse
              ? 'text-[#FAF7F2]/65 border-[#FAF7F2]/20'
              : 'text-muted-foreground border-border'
          }`}
        >
          Atelier
        </span>
      </span>
    </Link>
  );
}
