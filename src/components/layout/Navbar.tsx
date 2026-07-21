import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { Logo } from './Logo';
import { ThemeToggle } from './ThemeToggle';

export function Navbar() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background">
      <nav className="container mx-auto flex h-16 md:h-24 items-center justify-between">
        <Logo />

        <div className="hidden md:flex items-center gap-8">
          <Link to="/quizzes" className="text-base font-bold text-muted-foreground hover:text-foreground transition-colors">
            Quizzes
          </Link>
          <Link to="/topic-practice" className="text-base font-bold text-muted-foreground hover:text-foreground transition-colors">
            Categories
          </Link>
          <Link to="/blog" className="text-base font-bold text-muted-foreground hover:text-foreground transition-colors">
            Blog
          </Link>
          {user && (
            <>
              <Link to="/dashboard" className="text-base font-bold text-muted-foreground hover:text-foreground transition-colors">
                Dashboard
              </Link>
              <Link to="/upload" className="text-base font-bold text-muted-foreground hover:text-foreground transition-colors">
                Upload
              </Link>
            </>
          )}
        </div>

        <div className="hidden md:flex items-center gap-6">
          <ThemeToggle />
          {user ? (
            <div className="flex items-center gap-6">
              <span className="text-base text-muted-foreground">
                {user.email}
              </span>
              <Button variant="ghost" onClick={handleSignOut}>
                Sign Out
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-6">
              <Link
                to="/auth"
                className="text-base font-bold text-muted-foreground hover:text-foreground transition-colors"
              >
                Sign In
              </Link>
              <Link to="/auth?mode=signup">
                <Button>Get Started</Button>
              </Link>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <ThemeToggle />
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-expanded={mobileMenuOpen}
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? 'Close' : 'Menu'}
          </Button>
        </div>
      </nav>

      {mobileMenuOpen && (
        <div className="md:hidden border-t bg-background animate-fade-in">
          <div className="container mx-auto px-4 py-4 space-y-3">
            {/* Public Links */}
            <Link
              to="/quizzes"
              onClick={() => setMobileMenuOpen(false)}
              className="block text-sm py-2 text-muted-foreground hover:text-foreground"
            >
              Quizzes
            </Link>
            <Link
              to="/topic-practice"
              onClick={() => setMobileMenuOpen(false)}
              className="block text-sm py-2 text-muted-foreground hover:text-foreground"
            >
              Categories
            </Link>
            <Link
              to="/blog"
              onClick={() => setMobileMenuOpen(false)}
              className="block text-sm py-2 text-muted-foreground hover:text-foreground"
            >
              Blog
            </Link>

            {user ? (
              <>
                <div className="border-t border-border pt-3" />
                <Link
                  to="/dashboard"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block text-sm py-2 text-muted-foreground hover:text-foreground"
                >
                  Dashboard
                </Link>
                <Link
                  to="/upload"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block text-sm py-2 text-muted-foreground hover:text-foreground"
                >
                  Upload
                </Link>
                <div className="pt-3 border-t">
                  <Button variant="ghost" size="sm" onClick={handleSignOut} className="w-full justify-start">
                    Sign Out
                  </Button>
                </div>
              </>
            ) : (
              <>
                <div className="border-t border-border pt-3" />
                <Link
                  to="/auth"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block text-sm py-2 text-muted-foreground hover:text-foreground"
                >
                  Sign In
                </Link>
                <Link to="/auth?mode=signup" onClick={() => setMobileMenuOpen(false)}>
                  <Button size="sm" className="w-full">Get Started</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
