import { ReactNode, useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  FileUp,
  Sparkles,
  BookOpen,
  Brain,
  BarChart3,
  Settings,
  LogOut,
  Plus,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { Navbar } from './Navbar';
import { Logo } from './Logo';
import { ThemeToggle } from './ThemeToggle';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';

interface LayoutProps {
  children: ReactNode;
  hideNavbar?: boolean;
  hideFooter?: boolean;
}

const WORKSPACE_PREFIXES = [
  '/dashboard',
  '/upload',
  '/document',
  '/quizzes',
  '/topic-practice',
  '/review',
  '/analytics',
  '/settings',
  '/quiz/',
];

const NAV_GROUPS: {
  label: string;
  items: { to: string; label: string; icon: typeof LayoutDashboard; badge?: string }[];
}[] = [
  {
    label: 'Study',
    items: [
      { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/upload', label: 'Import Notes', icon: FileUp },
      { to: '/topic-practice', label: 'Topic Practice', icon: Sparkles, badge: 'Soon' },
      { to: '/quizzes', label: 'My Quizzes', icon: BookOpen },
    ],
  },
  {
    label: 'Retention',
    items: [
      { to: '/review', label: 'Review Centre', icon: Brain },
      { to: '/analytics', label: 'Analytics', icon: BarChart3 },
    ],
  },
  {
    label: 'Account',
    items: [{ to: '/settings', label: 'Settings', icon: Settings }],
  },
];

const MOBILE_TABS = [
  { to: '/dashboard', label: 'Home', icon: LayoutDashboard },
  { to: '/upload', label: 'Import', icon: FileUp },
  { to: '/quizzes', label: 'Quizzes', icon: BookOpen },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/review', label: 'Review', icon: Brain },
  { to: '/topic-practice', label: 'Topics', icon: Sparkles },
];

export function Layout({ children, hideNavbar = false, hideFooter = false }: LayoutProps) {
  const { user, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('quizforge-sidebar-collapsed') === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('quizforge-sidebar-collapsed', String(sidebarCollapsed));
    } catch {
      // ignore storage quota / privacy errors
    }
  }, [sidebarCollapsed]);

  const isWorkspaceRoute =
    Boolean(user) &&
    !hideNavbar &&
    WORKSPACE_PREFIXES.some((prefix) => location.pathname.startsWith(prefix));

  const isActive = (path: string) =>
    location.pathname === path || (path !== '/dashboard' && location.pathname.startsWith(path + '/'));

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  if (isWorkspaceRoute) {
    return (
      <div className="min-h-screen flex bg-background text-foreground overflow-x-hidden">
          {/* Desktop Workspace Sidebar */}
          <aside
            className={`hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 border-r bg-sidebar transition-[width] duration-200 z-30 ${
              sidebarCollapsed ? 'lg:w-[72px]' : 'lg:w-64'
            }`}
          >
            <div
              className={`flex h-16 items-center border-b border-sidebar-border ${
                sidebarCollapsed ? 'justify-center px-2' : 'justify-between px-4'
              }`}
            >
              {!sidebarCollapsed && <Logo />}
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setSidebarCollapsed((prev) => !prev)}
                aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Minimize sidebar'}
                title={sidebarCollapsed ? 'Expand sidebar' : 'Minimize sidebar'}
                className="h-8 w-8 text-muted-foreground hover:text-foreground shrink-0"
              >
                {sidebarCollapsed ? (
                  <PanelLeftOpen className="h-4 w-4" />
                ) : (
                  <PanelLeftClose className="h-4 w-4" />
                )}
              </Button>
            </div>

            <div className={sidebarCollapsed ? 'p-2.5' : 'p-4'}>
              <Link to="/upload" title="Import Material">
                <Button
                  className={`w-full font-medium shadow-sm ${
                    sidebarCollapsed ? 'justify-center px-0' : 'justify-start gap-2'
                  }`}
                >
                  <Plus className="h-4 w-4 shrink-0" />
                  {!sidebarCollapsed && <span>Import Material</span>}
                </Button>
              </Link>
            </div>

            <nav
              className={`flex-1 overflow-y-auto space-y-5 pb-6 ${
                sidebarCollapsed ? 'px-2' : 'px-3'
              }`}
              aria-label="Workspace navigation"
            >
              {NAV_GROUPS.map((group) => (
                <div key={group.label}>
                  {!sidebarCollapsed && (
                    <div className="px-3 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      {group.label}
                    </div>
                  )}
                  <div className="space-y-0.5">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const active = isActive(item.to);
                      return (
                        <Link
                          key={item.to}
                          to={item.to}
                          title={sidebarCollapsed ? item.label : undefined}
                          className={`flex items-center rounded-lg py-2 text-sm font-medium transition-colors ${
                            sidebarCollapsed ? 'justify-center px-2' : 'gap-3 px-3'
                          } ${
                            active
                              ? 'bg-primary/10 text-primary'
                              : 'text-muted-foreground hover:bg-sidebar-accent hover:text-foreground'
                          }`}
                        >
                          <Icon className="h-4 w-4 shrink-0" />
                          {!sidebarCollapsed && (
                            <>
                              <span className="truncate flex-1">{item.label}</span>
                              {item.badge && (
                                <span className="text-[10px] font-mono-tabular uppercase tracking-wider px-1.5 py-0.5 rounded bg-primary/15 text-primary font-semibold shrink-0">
                                  {item.badge}
                                </span>
                              )}
                            </>
                          )}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              ))}
            </nav>

            <div className={`border-t border-sidebar-border space-y-2 ${sidebarCollapsed ? 'p-2' : 'p-3'}`}>
              <div
                className={`flex items-center py-1 ${
                  sidebarCollapsed ? 'justify-center' : 'justify-between px-2'
                }`}
              >
                {!sidebarCollapsed && (
                  <span className="text-xs text-muted-foreground truncate max-w-[150px]" title={user?.email || ''}>
                    {user?.email}
                  </span>
                )}
                <ThemeToggle />
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleSignOut}
                title={sidebarCollapsed ? 'Sign Out' : undefined}
                className={`w-full text-muted-foreground hover:text-destructive ${
                  sidebarCollapsed ? 'justify-center px-0' : 'justify-start gap-2'
                }`}
              >
                <LogOut className="h-4 w-4 shrink-0" />
                {!sidebarCollapsed && <span>Sign Out</span>}
              </Button>
            </div>
          </aside>

          {/* Main Content Area */}
          <div
            className={`flex-1 flex flex-col min-w-0 transition-[padding] duration-200 ${
              sidebarCollapsed ? 'lg:pl-[72px]' : 'lg:pl-64'
            }`}
          >
            {/* Mobile Top Header */}
            <header className="lg:hidden sticky top-0 z-40 flex h-14 items-center justify-between border-b bg-background/95 backdrop-blur px-4">
              <Logo />
              <div className="flex items-center gap-2">
                <Link to="/settings">
                  <Button variant="ghost" size="icon" aria-label="Settings" className="h-9 w-9">
                    <Settings className="h-4 w-4" />
                  </Button>
                </Link>
                <ThemeToggle />
              </div>
            </header>

            <main className="flex-1 w-full min-w-0 pb-24 lg:pb-6 overflow-x-hidden">{children}</main>
          </div>

          {/* Mobile Fixed Bottom Thumb-Zone Navigation */}
          <nav
            aria-label="Mobile navigation"
            className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/85"
          >
            <div className="grid grid-cols-6 h-16 max-w-lg mx-auto px-1">
              {MOBILE_TABS.map((tab) => {
                const Icon = tab.icon;
                const active = isActive(tab.to);
                return (
                  <Link
                    key={tab.to}
                    to={tab.to}
                    className={`flex flex-col items-center justify-center gap-1 min-w-0 text-[10px] sm:text-[11px] font-medium transition-colors ${
                      active ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    <div className={`px-2.5 py-1 rounded-full transition-colors ${active ? 'bg-primary/12' : ''}`}>
                      <Icon className="h-4 w-4" />
                    </div>
                    <span className="truncate max-w-full px-0.5">{tab.label}</span>
                  </Link>
                );
              })}
            </div>
          </nav>

        </div>
    );
  }

  return (
      <div className="min-h-screen flex flex-col bg-background">
        {!hideNavbar && <Navbar />}

        <main className="flex-1">{children}</main>

        {!hideFooter && (
          <footer className="border-t border-[#FAF7F2]/15 bg-[#0F2218] text-[#FAF7F2]">
            <div className="container mx-auto px-4 sm:px-6 lg:px-8">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-8 sm:gap-10 py-12 sm:py-14">
                <div className="md:col-span-5 space-y-4">
                  <Logo variant="inverse" />
                  <p className="text-sm text-[#FAF7F2]/75 leading-relaxed max-w-sm">
                    Text-first AI study &amp; exam-preparation studio engineered for GATE, JEE, NEET, and UPSC mastery.
                  </p>
                  <div className="font-mono-tabular text-[11px] uppercase tracking-[0.16em] text-[#84C7A0]/80">
                    TEXT-FIRST · SERVER-GRADED · SM-2 RETENTION
                  </div>
                </div>

                <div className="md:col-span-4 space-y-3">
                  <div className="font-mono-tabular text-[11px] uppercase tracking-[0.18em] text-[#84C7A0] font-semibold">
                    Exam Tracks
                  </div>
                  <nav aria-label="Exam track links" className="grid grid-cols-2 gap-x-6 gap-y-2.5 text-sm">
                    <Link to="/gate-quizzes" className="text-[#FAF7F2]/75 hover:text-[#FAF7F2] transition-colors">
                      GATE Quizzes
                    </Link>
                    <Link to="/jee-quizzes" className="text-[#FAF7F2]/75 hover:text-[#FAF7F2] transition-colors">
                      JEE Quizzes
                    </Link>
                    <Link to="/neet-quizzes" className="text-[#FAF7F2]/75 hover:text-[#FAF7F2] transition-colors">
                      NEET Quizzes
                    </Link>
                    <Link to="/upsc-quizzes" className="text-[#FAF7F2]/75 hover:text-[#FAF7F2] transition-colors">
                      UPSC Quizzes
                    </Link>
                  </nav>
                </div>

                <div className="md:col-span-3 space-y-3">
                  <div className="font-mono-tabular text-[11px] uppercase tracking-[0.18em] text-[#84C7A0] font-semibold">
                    Platform
                  </div>
                  <nav aria-label="Platform links" className="flex flex-col gap-2.5 text-sm">
                    <Link to="/topic-practice" className="text-[#FAF7F2]/75 hover:text-[#FAF7F2] transition-colors">
                      Topic Practice (Soon)
                    </Link>
                    <Link to="/blog" className="text-[#FAF7F2]/75 hover:text-[#FAF7F2] transition-colors">
                      Editorial Journal
                    </Link>
                    <Link to="/support" className="text-[#FAF7F2]/75 hover:text-[#FAF7F2] transition-colors">
                      Support
                    </Link>
                    <Link to="/feedback" className="text-[#FAF7F2]/75 hover:text-[#FAF7F2] transition-colors">
                      Feedback
                    </Link>
                  </nav>
                </div>
              </div>

              <div className="border-t border-[#FAF7F2]/15 py-5 sm:pr-20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-[#FAF7F2]/60">
                <p>© {new Date().getFullYear()} QuizForge. All rights reserved.</p>
                <p className="font-mono-tabular text-[11px]">
                  Zero binary PDF storage · Browser-parsed
                </p>
              </div>
            </div>
          </footer>
        )}
      </div>
  );
}
