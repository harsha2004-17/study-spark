import { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from './Navbar';
import { ChatProvider } from '../../chatbot/context/ChatProvider';
import { ChatWindow } from '../../chatbot/components/ChatWindow';
import { ChatbotWelcome } from '../../features/chatbot/components/ChatbotWelcome';

interface LayoutProps {
  children: ReactNode;
  hideNavbar?: boolean;
  hideFooter?: boolean;
}

export function Layout({ children, hideNavbar = false, hideFooter = false }: LayoutProps) {
  return (
    <ChatProvider>
      <div className="min-h-screen flex flex-col bg-background">
        {!hideNavbar && <Navbar />}

      <main className="flex-1">
        {children}
      </main>
      {!hideFooter && (
        <footer className="border-t py-8 mt-8">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="text-sm text-muted-foreground">
              <p className="font-medium text-foreground mb-1">QuizForge</p>
              <p>AI-powered quiz generator for exam-focused learning</p>
              <p className="mt-1">Designed for students preparing for GATE, JEE, NEET, and UPSC</p>
            </div>
            <nav className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
              <a href="/about" className="hover:text-foreground transition-colors">About</a>
              <a href="/features" className="hover:text-foreground transition-colors">Features</a>
              <a href="/faq" className="hover:text-foreground transition-colors">FAQ</a>
              <Link to="/blog" className="hover:text-foreground transition-colors">Blog</Link>
              <Link to="/support" className="hover:text-foreground transition-colors">Support</Link>
              <Link to="/feedback" className="hover:text-foreground transition-colors">Feedback</Link>
              <a href="/privacy" className="hover:text-foreground transition-colors">Privacy</a>
              <a href="/terms" className="hover:text-foreground transition-colors">Terms</a>
            </nav>
          </div>
          <div className="mt-6 pt-6 border-t text-xs text-muted-foreground flex flex-wrap items-center justify-between gap-4">
            <p>© {new Date().getFullYear()} QuizForge. All rights reserved.</p>
          </div>
        </div>
      </footer>
      )}
      <ChatbotWelcome />
      <ChatWindow />
    </div>
    </ChatProvider>
  );
}
