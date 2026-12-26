import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  LayoutDashboard,
  FileUp,
  Brain,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  X,
  ArrowUpRight,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAuth } from '@/hooks/useAuth';
import { Logo } from './Logo';
import { ThemeToggle } from './ThemeToggle';

const PUBLIC_LINKS = [
  { to: '/quizzes', label: 'Quizzes' },
  { to: '/topic-practice', label: 'Categories' },
  { to: '/blog', label: 'Blog' },
];

const WORKSPACE_LINKS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/upload', label: 'Import', icon: FileUp },
  { to: '/review', label: 'Review', icon: Brain },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function Navbar() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const isActive = (path: string) =>
    location.pathname === path || location.pathname.startsWith(path + '/');

  const handleSignOut = async () => {
    setMobileMenuOpen(false);
    await signOut();
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-50 w-full px-3 sm:px-6 pt-3 sm:pt-4 pointer-events-none">
      <div className="mx-auto max-w-5xl pointer-events-auto">
        <nav
          aria-label="Primary navigation"
          data-nav-capsule
          className={`flex h-12 sm:h-14 items-center justify-between gap-3 rounded-full border px-3.5 sm:px-5 transition-all duration-300 backdrop-blur-md ${
            scrolled
              ? 'border-[#FAF7F2]/20 bg-[#12271D]/95 shadow-[0_12px_34px_-12px_rgba(12,26,19,0.55)]'
              : 'border-[#FAF7F2]/15 bg-[#152D21]/90 shadow-[0_8px_24px_-12px_rgba(12,26,19,0.4)]'
          }`}
        >
          {/* Left: Official Logo */}
          <Logo variant="inverse" className="shrink-0" />

          {/* Center: Public Navigation Links */}
          <div className="hidden md:flex items-center gap-6 lg:gap-8">
            {PUBLIC_LINKS.map((item) => {
              const active = isActive(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`relative whitespace-nowrap py-1 text-[13px] font-medium tracking-wide transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#84C7A0] rounded-sm ${
                    active
                      ? 'text-[#FAF7F2]'
                      : 'text-[#FAF7F2]/75 hover:text-[#FAF7F2]'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute inset-x-0 -bottom-0.5 h-[1.5px] bg-[#84C7A0] rounded-full" />
                  )}
                </Link>
              );
            })}
          </div>

          {/* Right: Theme Toggle & Sign In / Authenticated Workspace */}
          <div className="hidden md:flex items-center gap-2.5 lg:gap-3 shrink-0">
            <ThemeToggle variant="capsule" />

            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 sm:h-9 gap-1.5 rounded-full border border-[#FAF7F2]/20 bg-[#FAF7F2]/10 px-3.5 text-[13px] font-medium text-[#FAF7F2] hover:bg-[#FAF7F2]/20 hover:text-[#FAF7F2]"
                  >
                    <span>Workspace</span>
                    <ChevronDown className="h-3.5 w-3.5 text-[#84C7A0]" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56 rounded-xl">
                  <DropdownMenuLabel className="font-mono-tabular text-[11px] font-normal text-muted-foreground truncate">
                    {user.email}
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {WORKSPACE_LINKS.map((item) => {
                    const Icon = item.icon;
                    return (
                      <DropdownMenuItem key={item.to} asChild>
                        <Link to={item.to} className="flex items-center gap-2.5 cursor-pointer">
                          <Icon className="h-4 w-4 text-muted-foreground" />
                          <span>{item.label}</span>
                        </Link>
                      </DropdownMenuItem>
                    );
                  })}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={handleSignOut}
                    className="flex items-center gap-2.5 text-destructive focus:text-destructive cursor-pointer"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>Sign Out</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Link
                to="/auth"
                className="whitespace-nowrap rounded-full border border-[#FAF7F2]/20 bg-[#FAF7F2]/10 px-4 py-1.5 text-[13px] font-medium text-[#FAF7F2] hover:bg-[#FAF7F2]/20 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#84C7A0]"
              >
                Sign In
              </Link>
            )}
          </div>

          {/* Mobile Controls (<768px) */}
          <div className="flex items-center gap-2 md:hidden shrink-0">
            <ThemeToggle variant="capsule" />
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-expanded={mobileMenuOpen}
              aria-label="Toggle navigation menu"
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#FAF7F2]/20 bg-[#FAF7F2]/10 px-3 text-xs font-medium text-[#FAF7F2] hover:bg-[#FAF7F2]/20 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#84C7A0]"
            >
              {mobileMenuOpen ? (
                <>
                  <X className="h-3.5 w-3.5" />
                  <span>Close</span>
                </>
              ) : (
                <>
                  <Menu className="h-3.5 w-3.5" />
                  <span>Menu</span>
                </>
              )}
            </button>
          </div>
        </nav>

        {/* Mobile Capsule Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden mt-2 rounded-2xl border border-[#FAF7F2]/15 bg-[#12271D]/95 p-4 text-[#FAF7F2] shadow-xl backdrop-blur-md animate-fade-in">
            <div className="space-y-1">
              <div className="font-mono-tabular text-[10px] uppercase tracking-[0.18em] text-[#84C7A0] pb-1">
                Explore
              </div>
              {PUBLIC_LINKS.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center justify-between min-h-[44px] border-b border-[#FAF7F2]/10 text-sm font-medium transition-colors ${
                    isActive(item.to)
                      ? 'text-[#84C7A0]'
                      : 'text-[#FAF7F2]/90 hover:text-[#FAF7F2]'
                  }`}
                >
                  <span>{item.label}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-[#FAF7F2]/50" />
                </Link>
              ))}
            </div>

            {user ? (
              <div className="mt-4 space-y-1">
                <div className="flex items-center justify-between pb-1">
                  <span className="font-mono-tabular text-[10px] uppercase tracking-[0.18em] text-[#84C7A0]">
                    Workspace
                  </span>
                  <span className="font-mono-tabular text-[11px] text-[#FAF7F2]/65 truncate max-w-[180px]">
                    {user.email}
                  </span>
                </div>
                {WORKSPACE_LINKS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`flex items-center gap-3 min-h-[44px] border-b border-[#FAF7F2]/10 text-sm font-medium transition-colors ${
                        isActive(item.to)
                          ? 'text-[#84C7A0]'
                          : 'text-[#FAF7F2]/90 hover:text-[#FAF7F2]'
                      }`}
                    >
                      <Icon className="h-4 w-4 text-[#84C7A0]" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
                <div className="pt-3">
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="w-full h-11 rounded-full border border-[#FAF7F2]/20 bg-[#FAF7F2]/10 flex items-center justify-center gap-2 text-sm font-medium text-[#FAF7F2] hover:bg-[#FAF7F2]/20 transition-colors"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign Out
                  </button>
                </div>
              </div>
            ) : (
              <div className="pt-3">
                <Link
                  to="/auth"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full h-11 rounded-full border border-[#FAF7F2]/25 bg-[#FAF7F2] text-[#12271D] flex items-center justify-center text-sm font-semibold hover:bg-[#FAF7F2]/90 transition-colors"
                >
                  Sign In
                </Link>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
