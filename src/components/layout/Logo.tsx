import { Link } from 'react-router-dom';

export function Logo() {
  return (
    <Link to="/" className="flex items-center">
      <img
        src="/logo.svg"
        alt="QuizForge"
        className="h-[80px] w-auto"
      />
    </Link>
  );
}
