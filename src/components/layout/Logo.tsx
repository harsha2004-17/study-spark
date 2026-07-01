import { Link } from 'react-router-dom';

export function Logo() {
  return (
    <Link to="/" className="flex items-center">
      <img
        src="/quizforge-logo.svg"
        alt="QuizForge"
        className="h-14 w-auto dark:invert transition-all duration-300"
      />
    </Link>
  );
}
