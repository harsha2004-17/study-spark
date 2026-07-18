import { Link } from 'react-router-dom';

export function Logo() {
  return (
    <Link to="/" className="flex items-center">
      <img
        src="/quizforge-logo.svg"
        alt="QuizForge"
        width={64}
        height={64}
        className="h-16 w-auto dark:invert transition-all duration-300"
      />
    </Link>
  );
}
