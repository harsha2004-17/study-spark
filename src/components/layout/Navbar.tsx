import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';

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
      <nav className="container mx-auto flex h-14 items-center justify-between px-4">
        {/* Logo */}
        <Link to="/" className="flex items-center text-foreground">
          <img
            src="/quizforge%20logo.svg"
            alt="QuizForge"
            className="h-16 w-16 md:h-20 md:w-20"
          />
        </Link>

        {/* Desktop Navigation */}
        {user && (
          <div className="hidden md:flex items-center gap-6">
            <Link to="/dashboard" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
              Dashboard
            </Link>
            <Link to="/upload" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
              Upload
            </Link>
            <Link to="/quizzes" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
              Quizzes
            </Link>
          </div>
        )}

        {/* Auth Actions */}
        <div className="hidden md:flex items-center gap-4">
          {user ? (
            <div className="flex items-center gap-4">
              <span className="text-sm text-muted-foreground">
                {user.email}
              </span>
              <Button variant="ghost" size="sm" onClick={handleSignOut}>
                Sign Out
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link to="/auth">
                <Button variant="ghost" size="sm">Sign In</Button>
              </Link>
              <Link to="/auth?mode=signup">
                <Button size="sm">Get Started</Button>
              </Link>
            </div>
          )}
        </div>

        {/* Mobile Menu Button */}
        <Button 
          variant="ghost" 
          size="sm" 
          className="md:hidden p-2"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        >
          {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </Button>
      </nav>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t bg-background">
          <div className="container mx-auto px-4 py-4 space-y-3">
            {user ? (
              <>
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
                <Link 
                  to="/quizzes" 
                  onClick={() => setMobileMenuOpen(false)}
                  className="block text-sm py-2 text-muted-foreground hover:text-foreground"
                >
                  Quizzes
                </Link>
                <div className="pt-3 border-t">
                  <Button variant="ghost" size="sm" onClick={handleSignOut} className="w-full justify-start">
                    Sign Out
                  </Button>
                </div>
              </>
            ) : (
              <>
                <Link to="/auth" onClick={() => setMobileMenuOpen(false)}>
                  <Button variant="ghost" size="sm" className="w-full">Sign In</Button>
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
