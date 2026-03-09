import { Link } from 'react-router-dom';

export function Logo() {
  return (
    <Link to="/" className="flex items-center">
      <img
        src="/quizforge-logo.svg"
        alt="QuizForge"
        className="h-[80px] w-auto mix-blend-multiply dark:mix-blend-screen"
      />
    </Link>
  );
}
